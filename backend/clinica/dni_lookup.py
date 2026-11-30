"""DNI name lookup through the same Codart contract used by the hotel app."""
import json
import socket
from datetime import datetime
from http.client import HTTPException
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, HTTPRedirectHandler, build_opener

from django.conf import settings
from django.utils import timezone
from rest_framework.exceptions import APIException
from rest_framework.throttling import UserRateThrottle


class DniLookupError(APIException):
    def __init__(self, message, status_code, code):
        self.status_code = status_code
        super().__init__({"error": message, "code": code})


class DniLookupThrottle(UserRateThrottle):
    scope = "dni_lookup"
    rate = "10/min"


class NoRedirect(HTTPRedirectHandler):
    # Never forward the provider's bearer token to a redirected destination.
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def birth_date(value):
    """Normalize known provider date formats; missing/invalid dates stay empty."""
    if not isinstance(value, str):
        return None
    value = value.strip()
    try:
        parsed = datetime.fromisoformat(value).date()
        return parsed.isoformat() if parsed <= timezone.localdate() else None
    except ValueError:
        pass
    for pattern in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
        try:
            parsed = datetime.strptime(value, pattern).date()
            return parsed.isoformat() if parsed <= timezone.localdate() else None
        except ValueError:
            continue
    return None


def lookup_dni(dni):
    token = settings.DNI_API_TOKEN.strip()
    endpoint = settings.DNI_API_URL
    parsed = urlsplit(endpoint)
    local_test = settings.DEBUG and parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost")
    if not token or "{dni}" not in endpoint or (parsed.scheme != "https" and not local_test):
        raise DniLookupError("La consulta de DNI no está disponible. Puedes completar los datos manualmente.", 503, "DNI_NO_DISPONIBLE")
    request = Request(endpoint.replace("{dni}", dni), headers={
        "Authorization": f"Bearer {token}", "Accept": "application/json",
    })
    try:
        with build_opener(NoRedirect()).open(request, timeout=settings.DNI_API_TIMEOUT) as response:
            raw = response.read(65537)
        if len(raw) > 65536:
            raise ValueError("Response too large")
        payload = json.loads(raw)
    except HTTPError as error:
        error.close()
        if error.code in (404, 422):
            raise DniLookupError("No se encontraron datos para ese DNI. Revisa el número o completa los datos manualmente.", 404, "DNI_NO_ENCONTRADO") from None
        if error.code == 429:
            raise DniLookupError("El servicio de DNI alcanzó su límite de consultas. Inténtalo más tarde o registra los datos manualmente.", 503, "DNI_LIMITE_PROVEEDOR") from None
        raise DniLookupError("El servicio de DNI no está disponible en este momento. Puedes continuar manualmente.", 503, "DNI_NO_DISPONIBLE") from None
    except (TimeoutError, socket.timeout):
        raise DniLookupError("La consulta de DNI tardó demasiado. Inténtalo nuevamente o completa los datos manualmente.", 504, "DNI_TIEMPO_AGOTADO") from None
    except URLError as error:
        timeout = isinstance(error.reason, (TimeoutError, socket.timeout))
        raise DniLookupError("No se pudo conectar con el servicio de DNI. Puedes completar los datos manualmente.", 504 if timeout else 503, "DNI_NO_DISPONIBLE") from None
    except (OSError, HTTPException):
        raise DniLookupError("La conexión con el servicio de DNI se interrumpió. Puedes continuar manualmente.", 503, "DNI_NO_DISPONIBLE") from None
    except (ValueError, UnicodeError):
        raise DniLookupError("El servicio de DNI devolvió una respuesta que no se pudo interpretar. Completa los datos manualmente.", 502, "DNI_RESPUESTA_INVALIDA") from None

    if not isinstance(payload, dict):
        raise DniLookupError("El servicio de DNI devolvió una respuesta inválida. Puedes continuar manualmente.", 502, "DNI_RESPUESTA_INVALIDA")
    if payload.get("success") is False:
        raise DniLookupError("No se encontraron datos para ese DNI. Puedes registrarlos manualmente.", 404, "DNI_NO_ENCONTRADO")
    data = next((payload[key] for key in ("result", "data") if isinstance(payload.get(key), dict)), payload)
    def value(*keys):
        return next((data[key].strip() for key in keys if isinstance(data.get(key), str) and data[key].strip()), "")
    names = value("first_name", "nombres", "nombre")
    paternal = value("first_last_name", "apellidoPaterno", "apellido_paterno", "paterno")
    maternal = value("second_last_name", "apellidoMaterno", "apellido_materno", "materno")
    surnames = " ".join(part for part in (paternal, maternal) if part)
    returned_dni = value("dni", "numeroDocumento", "numero_documento", "document_number")
    if not names and not surnames:
        raise DniLookupError("No se encontraron datos para ese DNI. Puedes registrarlos manualmente.", 404, "DNI_NO_ENCONTRADO")
    if not names or not surnames or max(len(names), len(surnames)) > 100 or (returned_dni and returned_dni != dni):
        raise DniLookupError("El servicio no devolvió datos completos y coincidentes. Revisa el DNI o completa los datos manualmente.", 502, "DNI_RESPUESTA_INVALIDA")
    # Return only the fields needed to register a patient; never persist raw data.
    result = {"dni": dni, "nombres": names, "apellidos": surnames}
    birthday = birth_date(value("birth_date", "fecha_nacimiento", "fechaNacimiento", "date_of_birth"))
    if birthday:
        result["fecha_nacimiento"] = birthday
    address = value("address", "direccion", "domicilio")
    if address and len(address) <= 255 and address.casefold() not in ("-", "sin datos", "sin direccion", "sin dirección", "no disponible", "null", "n/a", "data in credit", "data in credits"):
        result["direccion"] = address
    return result
