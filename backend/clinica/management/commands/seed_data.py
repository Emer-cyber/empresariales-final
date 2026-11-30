from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import date, time, timedelta
from clinica.models import (
    Especialidad,
    PerfilMedico,
    Paciente,
    CitaMedica,
    ConsultaHistorial,
    Medicamento,
    RecetaMedica,
    DetalleReceta,
)


class Command(BaseCommand):
    help = "Pobla la base de datos con datos clínicos realistas y un superusuario admin"

    def handle(self, *args, **kwargs):
        self.stdout.write("Inicializando seed de datos para MediSync...")

        # 1. Superusuario
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@medisync.pe", "admin123")
            self.stdout.write(self.style.SUCCESS("✓ Superusuario creado: admin / admin123"))

        # 2. Especialidades
        especialidades_data = [
            ("Medicina General", "Atención médica primaria integral para adultos y niños.", "Stethoscope"),
            ("Cardiología", "Prevención, diagnóstico y tratamiento de enfermedades cardiovasculares.", "HeartPulse"),
            ("Pediatría", "Atención especializada en el desarrollo, salud y patologías de niños y lactantes.", "Baby"),
            ("Dermatología", "Tratamiento de afecciones cutáneas, alergias de piel y cuidado dermatológico.", "ShieldCheck"),
            ("Traumatología", "Lesiones musculoesqueléticas, traumatismos óseos y articulares.", "Activity"),
            ("Neurología", "Diagnóstico y manejo de trastornos del sistema nervioso central y periférico.", "Brain"),
        ]

        especialidades = {}
        for nombre, desc, icono in especialidades_data:
            esp, _ = Especialidad.objects.get_or_create(
                nombre=nombre,
                defaults={"descripcion": desc, "icono": icono, "activa": True}
            )
            especialidades[nombre] = esp
        self.stdout.write(self.style.SUCCESS("✓ 6 Especialidades creadas."))

        # 3. Médicos (Usuarios + Perfiles)
        medicos_data = [
            ("carlos.mendoza", "Carlos", "Mendoza Ramos", "Medicina General", "CMP-48210", "958123456", time(8, 0), time(14, 0), 30),
            ("sofia.valdivia", "Sofía", "Valdivia Paredes", "Cardiología", "CMP-51204", "954789012", time(9, 0), time(15, 0), 40),
            ("javier.alvarez", "Javier", "Álvarez Zúñiga", "Pediatría", "CMP-46399", "959345678", time(8, 30), time(14, 30), 30),
            ("elena.quispe", "Elena", "Quispe Mercado", "Dermatología", "CMP-55912", "958901234", time(10, 0), time(16, 0), 30),
            ("mateo.delgado", "Mateo", "Delgado Guillén", "Traumatología", "CMP-49118", "957654321", time(8, 0), time(13, 0), 30),
        ]

        medicos = []
        for username, fname, lname, esp_name, cmp_num, telf, h_ini, h_fin, duracion in medicos_data:
            u, _ = User.objects.get_or_create(
                username=username,
                defaults={"first_name": fname, "last_name": lname, "email": f"{username}@medisync.pe"}
            )
            u.set_password("medico123")
            u.save()

            med, _ = PerfilMedico.objects.get_or_create(
                user=u,
                defaults={
                    "especialidad": especialidades[esp_name],
                    "numero_colegiatura": cmp_num,
                    "telefono": telf,
                    "horario_inicio": h_ini,
                    "horario_fin": h_fin,
                    "duracion_cita_minutos": duracion,
                    "biografia": f"Especialista con más de 10 años de experiencia en {esp_name}.",
                    "activo": True,
                }
            )
            medicos.append(med)
        self.stdout.write(self.style.SUCCESS("✓ 5 Médicos registrados con credenciales."))

        # 4. Pacientes
        pacientes_data = [
            ("72849102", "Juan Diego", "Morales Chávez", date(1995, 4, 12), "M", "958334455", "jmorales@gmail.com", "Av. Cayma 420, Arequipa", "O+", "Penicilina"),
            ("41928374", "María Fernanda", "López Abarca", date(1988, 11, 23), "F", "954112233", "mflopez@outlook.com", "Calle Mercaderes 115, Cercado", "A+", "Sulfas"),
            ("76543210", "Alejandro", "Castillo Benavides", date(2001, 7, 5), "M", "959778899", "acastillo@gmail.com", "Urb. Las Orquídeas B-12, JLB y Rivero", "O+", "Ninguna conocida"),
            ("48102938", "Lucía Valeria", "Pacheco Fuentes", date(1992, 1, 30), "F", "958889900", "luciapacheco@yahoo.com", "Av. Dolores 204, Paucarpata", "B+", "Ibuprofeno"),
            ("70192834", "Gabriel", "Rojas Miranda", date(2018, 9, 14), "M", "957445566", "padres.rojas@gmail.com", "Calle Zela 308, Yanahuara", "O-", "Ninguna conocida"),
        ]

        pacientes = []
        for dni, noms, apes, fnac, gen, telf, mail, dirr, gs, alergias in pacientes_data:
            pac, _ = Paciente.objects.get_or_create(
                dni=dni,
                defaults={
                    "nombres": noms,
                    "apellidos": apes,
                    "fecha_nacimiento": fnac,
                    "genero": gen,
                    "telefono": telf,
                    "email": mail,
                    "direccion": dirr,
                    "grupo_sanguineo": gs,
                    "alergias": alergias,
                }
            )
            pacientes.append(pac)
        self.stdout.write(self.style.SUCCESS("✓ 5 Pacientes registrados."))

        # 5. Medicamentos
        medicamentos_data = [
            ("MED-001", "Amoxicilina + Ácido Clavulánico", "Clavumox", "Tabletas 875/125mg", "Laboratorios Portugal", 120),
            ("MED-002", "Paracetamol", "Panadol Forte", "Tabletas 500mg", "GSK", 350),
            ("MED-003", "Ibuprofeno", "Doloral", "Tabletas 400mg", "Medifarma", 200),
            ("MED-004", "Losartán Potásico", "Cozaar", "Tabletas 50mg", "Merck", 85),
            ("MED-005", "Metformina Clorhidrato", "Glucophage", "Tabletas 850mg", "Laboratorios Roemmers", 110),
            ("MED-006", "Cetirizina Dihidrocloruro", "Alergical", "Tabletas 10mg", "Hersil", 95),
            ("MED-007", "Salbutamol Aerosol", "Ventolin", "Inhalador 100mcg/dosis", "GSK", 45),
            ("MED-008", "Omeprazol", "Gaseovet Gastro", "Cápsulas 20mg", "Bagó", 150),
        ]

        medicamentos = {}
        for cod, ng, nc, pres, lab, stock in medicamentos_data:
            med_obj, _ = Medicamento.objects.get_or_create(
                codigo=cod,
                defaults={
                    "nombre_generico": ng,
                    "nombre_comercial": nc,
                    "presentacion": pres,
                    "laboratorio": lab,
                    "stock_disponible": stock,
                }
            )
            medicamentos[cod] = med_obj
        self.stdout.write(self.style.SUCCESS("✓ 8 Medicamentos creados."))

        # 6. Citas Médicas y Consultas
        hoy = timezone.now().date()
        ayer = hoy - timedelta(days=1)
        pasado_manana = hoy + timedelta(days=2)

        # Cita 1: Atendida con Historial y Receta (Juan Morales con Dr. Carlos Mendoza)
        c1, _ = CitaMedica.objects.get_or_create(
            medico=medicos[0],
            fecha=ayer,
            hora=time(9, 0),
            defaults={
                "paciente": pacientes[0],
                "motivo_consulta": "Fiebre persistente de 3 días, dolor de garganta y congestión nasal.",
                "estado": "ATENDIDA",
                "notas_triaje": "PA: 110/70, Temp: 38.2°C, Peso: 72kg, SatO2: 98%",
            }
        )
        if not hasattr(c1, "historial_consulta"):
            ch1 = ConsultaHistorial.objects.create(
                cita=c1,
                diagnostico="Faringoamigdalitis aguda bacteriana (J03.9)",
                sintomas_encontrados="Amígdalas hiperémicas con exudado purulento bilateral. Adenopatías cervicales dolorosas.",
                plan_tratamiento="Antibioticoterapia oral por 7 días, antipirético condicional a fiebre, abundante hidratación y reposo por 48 horas.",
            )
            rec1 = RecetaMedica.objects.create(
                consulta=ch1,
                codigo_receta="REC-2026-001",
                indicaciones_generales="Tomar los medicamentos tras ingerir alimentos. Evitar bebidas frías.",
            )
            DetalleReceta.objects.create(
                receta=rec1,
                medicamento=medicamentos["MED-001"],
                dosis="1 tableta de 875/125mg",
                frecuencia="Cada 12 horas",
                duracion_dias=7,
                instrucciones_especificas="Cumplir los 7 días completos sin suspender.",
            )
            DetalleReceta.objects.create(
                receta=rec1,
                medicamento=medicamentos["MED-002"],
                dosis="1 tableta de 500mg",
                frecuencia="Cada 8 horas",
                duracion_dias=3,
                instrucciones_especificas="Tomar solo si la temperatura supera los 37.8°C.",
            )

        # Cita 2: Atendida (María López con Dra. Sofía Valdivia - Cardiología)
        c2, _ = CitaMedica.objects.get_or_create(
            medico=medicos[1],
            fecha=ayer,
            hora=time(10, 0),
            defaults={
                "paciente": pacientes[1],
                "motivo_consulta": "Control periódico de presión arterial y mareos matutinos.",
                "estado": "ATENDIDA",
                "notas_triaje": "PA: 145/90, FC: 78 lpm, Peso: 65kg",
            }
        )
        if not hasattr(c2, "historial_consulta"):
            ch2 = ConsultaHistorial.objects.create(
                cita=c2,
                diagnostico="Hipertensión arterial esencial estadio 1 (I10)",
                sintomas_encontrados="Presión arterial discretamente elevada. Ruidos cardíacos rítmicos sin soplos.",
                plan_tratamiento="Ajuste de dosis antihipertensiva. Dieta hiposódica y caminata diaria de 30 minutos.",
            )
            rec2 = RecetaMedica.objects.create(
                consulta=ch2,
                codigo_receta="REC-2026-002",
                indicaciones_generales="Control diario matutino de presión arterial en libreta.",
            )
            DetalleReceta.objects.create(
                receta=rec2,
                medicamento=medicamentos["MED-004"],
                dosis="1 tableta de 500mg",
                frecuencia="Cada 24 horas (en ayunas)",
                duracion_dias=30,
                instrucciones_especificas="Tomar a las 7:00 AM.",
            )

        # Citas para Hoy y Futuras
        CitaMedica.objects.get_or_create(
            medico=medicos[2],
            fecha=hoy,
            hora=time(9, 0),
            defaults={
                "paciente": pacientes[4], # Gabriel Rojas (niño)
                "motivo_consulta": "Control de niño sano y evaluación de esquema de vacunación.",
                "estado": "CONFIRMADA",
                "notas_triaje": "Peso: 19.5kg, Talla: 110cm",
            }
        )

        CitaMedica.objects.get_or_create(
            medico=medicos[0],
            fecha=hoy,
            hora=time(11, 0),
            defaults={
                "paciente": pacientes[2],
                "motivo_consulta": "Dolor abdominal recurrente post-ingesta de grasas.",
                "estado": "PENDIENTE",
            }
        )

        CitaMedica.objects.get_or_create(
            medico=medicos[3],
            fecha=pasado_manana,
            hora=time(10, 30),
            defaults={
                "paciente": pacientes[3],
                "motivo_consulta": "Brote alérgico en brazos tras contacto con detergente.",
                "estado": "CONFIRMADA",
            }
        )

        self.stdout.write(self.style.SUCCESS("✓ Citas médicas históricas y activas generadas exitosamente."))
        self.stdout.write(self.style.SUCCESS("¡Base de datos de MediSync lista y operativa!"))
