from django.core.management.base import BaseCommand
from django.contrib.auth.models import User, Group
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
        self.stdout.write("Inicializando seed enriquecido para MediSync...")

        # 1. Superusuario
        if not User.objects.filter(username="admin").exists():
            User.objects.create_superuser("admin", "admin@medisync.pe", "admin123")
            self.stdout.write(self.style.SUCCESS("[OK] Superusuario de demostración creado."))

        for username, group_name, password in (("recepcion", "Recepcion", "recepcion123"), ("farmacia", "Farmacia", "farmacia123")):
            group, _ = Group.objects.get_or_create(name=group_name)
            account, created = User.objects.get_or_create(username=username, defaults={"first_name": group_name})
            if created:
                account.set_password(password)
                account.save()
            account.groups.add(group)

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
        self.stdout.write(self.style.SUCCESS("[OK] 6 Especialidades registradas."))

        # 3. Médicos (Usuarios + Perfiles)
        medicos_data = [
            ("carlos.mendoza", "Carlos", "Mendoza Ramos", "Medicina General", "CMP-48210", "958123456", time(8, 0), time(14, 0), 30),
            ("sofia.valdivia", "Sofía", "Valdivia Paredes", "Cardiología", "CMP-51204", "954789012", time(9, 0), time(15, 0), 40),
            ("javier.alvarez", "Javier", "Álvarez Zúñiga", "Pediatría", "CMP-46399", "959345678", time(8, 30), time(14, 30), 30),
            ("elena.quispe", "Elena", "Quispe Mercado", "Dermatología", "CMP-55912", "958901234", time(10, 0), time(16, 0), 30),
            ("mateo.delgado", "Mateo", "Delgado Guillén", "Traumatología", "CMP-49118", "957654321", time(8, 0), time(13, 0), 30),
            ("patricia.huaman", "Patricia", "Huamán Cárdenas", "Neurología", "CMP-52319", "959887766", time(9, 0), time(15, 0), 45),
            ("fernando.zevallos", "Fernando", "Zevallos Pinto", "Traumatología", "CMP-47802", "958332211", time(14, 0), time(19, 0), 30),
        ]

        medicos = []
        for username, fname, lname, esp_name, cmp_num, telf, h_ini, h_fin, duracion in medicos_data:
            u, created = User.objects.get_or_create(
                username=username,
                defaults={"first_name": fname, "last_name": lname, "email": f"{username}@medisync.pe"}
            )
            if created:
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
                    "biografia": f"Especialista con más de 10 años de experiencia clínica en {esp_name}.",
                    "activo": True,
                }
            )
            medicos.append(med)
        self.stdout.write(self.style.SUCCESS(f"[OK] {len(medicos)} Médicos registrados con credenciales."))

        # 4. Pacientes (10 pacientes diversos con patologías y alergias)
        pacientes_data = [
            ("72849102", "Juan Diego", "Morales Chávez", date(1995, 4, 12), "M", "958334455", "jmorales@gmail.com", "Av. Cayma 420, Arequipa", "O+", "Penicilina"),
            ("41928374", "María Fernanda", "López Abarca", date(1988, 11, 23), "F", "954112233", "mflopez@outlook.com", "Calle Mercaderes 115, Cercado", "A+", "Sulfas"),
            ("76543210", "Alejandro", "Castillo Benavides", date(2001, 7, 5), "M", "959778899", "acastillo@gmail.com", "Urb. Las Orquídeas B-12, JLB y Rivero", "O+", "Ninguna conocida"),
            ("48102938", "Lucía Valeria", "Pacheco Fuentes", date(1992, 1, 30), "F", "958889900", "luciapacheco@yahoo.com", "Av. Dolores 204, Paucarpata", "B+", "Ibuprofeno"),
            ("70192834", "Gabriel", "Rojas Miranda", date(2018, 9, 14), "M", "957445566", "padres.rojas@gmail.com", "Calle Zela 308, Yanahuara", "O-", "Ninguna conocida"),
            ("71239845", "Renato Alonso", "Vargas Bustamante", date(1982, 3, 15), "M", "959114477", "rvargas@gmail.com", "Urb. Umacollo F-4, Yanahuara", "A+", "Aspirina"),
            ("43567812", "Rosa Elena", "Quispe Mamani", date(1975, 8, 20), "F", "958223344", "rositaquispe@gmail.com", "Av. Ejército 702, Yanahuara", "O+", "Ninguna conocida"),
            ("74819203", "Joaquín Sebastián", "Gutiérrez Tejada", date(2005, 12, 10), "M", "957889911", "joaquin.gt@hotmail.com", "Calle La Merced 312, Cercado", "B+", "Ninguna conocida"),
            ("46102934", "Carmen Rosa", "Arenas Córdova", date(1990, 6, 25), "F", "954667788", "carmen.arenas@outlook.com", "Av. Kennedy 510, Paucarpata", "O-", "AINEs y Paracetamol"),
            ("73920184", "Franco Matías", "Benavente Zegarra", date(1998, 9, 5), "M", "958774411", "fbenavente@gmail.com", "Calle Ugarte 205, Cercado", "AB+", "Amoxicilina"),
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
        self.stdout.write(self.style.SUCCESS(f"[OK] {len(pacientes)} Pacientes registrados en la clínica."))

        # 5. Medicamentos (Vademécum ampliado con alertas de stock)
        medicamentos_data = [
            ("MED-001", "Amoxicilina + Ácido Clavulánico", "Clavumox", "Tabletas 875/125mg", "Laboratorios Portugal", 120),
            ("MED-002", "Paracetamol", "Panadol Forte", "Tabletas 500mg", "GSK", 350),
            ("MED-003", "Ibuprofeno", "Doloral", "Tabletas 400mg", "Medifarma", 200),
            ("MED-004", "Losartán Potásico", "Cozaar", "Tabletas 50mg", "Merck", 85),
            ("MED-005", "Metformina Clorhidrato", "Glucophage", "Tabletas 850mg", "Laboratorios Roemmers", 110),
            ("MED-006", "Cetirizina Dihidrocloruro", "Alergical", "Tabletas 10mg", "Hersil", 95),
            ("MED-007", "Salbutamol Aerosol", "Ventolin", "Inhalador 100mcg/dosis", "GSK", 45),
            ("MED-008", "Omeprazol", "Gaseovet Gastro", "Cápsulas 20mg", "Bagó", 150),
            ("MED-009", "Ciprofloxacino", "Ciproxina", "Tabletas 500mg", "Bayer", 80),
            ("MED-010", "Loratadina", "Clarityne", "Tabletas 10mg", "Schering Plough", 140),
            ("MED-011", "Diclofenaco Sódico", "Voltaren", "Ampolla 75mg/3ml", "Novartis", 25), # Stock regular
            ("MED-012", "Insulina NPH Humana", "Humulin N", "Frasco ampolla 100UI/ml", "Eli Lilly", 8), # Stock crítico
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
        self.stdout.write(self.style.SUCCESS(f"[OK] {len(medicamentos)} Medicamentos en inventario."))

        # 6. Citas Médicas, Consultas y Recetas
        hoy = timezone.localdate()
        ayer = hoy - timedelta(days=1)
        anteayer = hoy - timedelta(days=2)
        manana = hoy + timedelta(days=1)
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
            rec1, _ = RecetaMedica.objects.get_or_create(
                codigo_receta=f"REC-{c1.pk}-DEMO",
                defaults={
                    "consulta": ch1,
                    "indicaciones_generales": "Tomar los medicamentos tras ingerir alimentos. Evitar bebidas frías.",
                }
            )
            DetalleReceta.objects.get_or_create(
                receta=rec1,
                medicamento=medicamentos["MED-001"],
                defaults={
                    "dosis": "1 tableta de 875/125mg",
                    "frecuencia": "Cada 12 horas",
                    "duracion_dias": 7,
                    "instrucciones_especificas": "Cumplir los 7 días completos sin suspender.",
                }
            )
            DetalleReceta.objects.get_or_create(
                receta=rec1,
                medicamento=medicamentos["MED-002"],
                defaults={
                    "dosis": "1 tableta de 500mg",
                    "frecuencia": "Cada 8 horas",
                    "duracion_dias": 3,
                    "instrucciones_especificas": "Tomar solo si la temperatura supera los 37.8°C.",
                }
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
            rec2, _ = RecetaMedica.objects.get_or_create(
                codigo_receta=f"REC-{c2.pk}-DEMO",
                defaults={
                    "consulta": ch2,
                    "indicaciones_generales": "Control diario matutino de presión arterial en libreta.",
                }
            )
            DetalleReceta.objects.get_or_create(
                receta=rec2,
                medicamento=medicamentos["MED-004"],
                defaults={
                    "dosis": "1 tableta de 50mg",
                    "frecuencia": "Cada 24 horas (en ayunas)",
                    "duracion_dias": 30,
                    "instrucciones_especificas": "Tomar a las 7:00 AM.",
                }
            )

        # Cita 3: Atendida (Renato Vargas con Dr. Mateo Delgado - Traumatología)
        c3, _ = CitaMedica.objects.get_or_create(
            medico=medicos[4],
            fecha=ayer,
            hora=time(11, 0),
            defaults={
                "paciente": pacientes[5],
                "motivo_consulta": "Esguince de tobillo derecho jugando fútbol, dolor agudo al pisar.",
                "estado": "ATENDIDA",
                "notas_triaje": "PA: 120/80, Peso: 78kg",
            }
        )
        if not hasattr(c3, "historial_consulta"):
            ch3 = ConsultaHistorial.objects.create(
                cita=c3,
                diagnostico="Esguince de ligamento lateral externo de tobillo grado II (S93.4)",
                sintomas_encontrados="Edema moderado bimaleolar externo con equimosis leve. Dolor a la palpación.",
                plan_tratamiento="Inmovilización con tobillera elástica por 10 días, crioterapia local por 15 min 3 veces al día.",
            )
            rec3, _ = RecetaMedica.objects.get_or_create(
                codigo_receta=f"REC-{c3.pk}-DEMO",
                defaults={
                    "consulta": ch3,
                    "indicaciones_generales": "Reposo relativo y elevación de miembro inferior.",
                }
            )
            DetalleReceta.objects.get_or_create(
                receta=rec3,
                medicamento=medicamentos["MED-011"],
                defaults={
                    "dosis": "1 ampolla de 75mg intramuscular",
                    "frecuencia": "Dosis única stat",
                    "duracion_dias": 1,
                    "instrucciones_especificas": "Aplicación en tópico de enfermería.",
                }
            )
            DetalleReceta.objects.get_or_create(
                receta=rec3,
                medicamento=medicamentos["MED-002"],
                defaults={
                    "dosis": "1 tableta de 500mg",
                    "frecuencia": "Cada 8 horas",
                    "duracion_dias": 4,
                    "instrucciones_especificas": "Analgesia oral condicional a dolor.",
                }
            )

        # Citas para Hoy (Confirmada y Pendiente)
        CitaMedica.objects.get_or_create(
            medico=medicos[2], # Pediatría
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
            medico=medicos[0], # Medicina General
            fecha=hoy,
            hora=time(11, 0),
            defaults={
                "paciente": pacientes[2], # Alejandro Castillo
                "motivo_consulta": "Dolor abdominal recurrente post-ingesta de grasas.",
                "estado": "PENDIENTE",
                "notas_triaje": "PA: 115/75, Temp: 36.6°C, Peso: 69kg",
            }
        )

        CitaMedica.objects.get_or_create(
            medico=medicos[5], # Neurología
            fecha=hoy,
            hora=time(14, 0),
            defaults={
                "paciente": pacientes[6], # Rosa Quispe
                "motivo_consulta": "Cefalea tensional frecuente en zona occipital y fotofobia.",
                "estado": "CONFIRMADA",
                "notas_triaje": "PA: 125/80, Peso: 62kg",
            }
        )

        # Citas para Días Siguientes (Confirmada y Cancelada)
        CitaMedica.objects.get_or_create(
            medico=medicos[3], # Dermatología
            fecha=pasado_manana,
            hora=time(10, 30),
            defaults={
                "paciente": pacientes[3], # Lucía Pacheco
                "motivo_consulta": "Brote alérgico en brazos tras contacto con detergente.",
                "estado": "CONFIRMADA",
            }
        )

        CitaMedica.objects.get_or_create(
            medico=medicos[1], # Cardiología
            fecha=manana,
            hora=time(11, 30),
            defaults={
                "paciente": pacientes[8], # Carmen Arenas
                "motivo_consulta": "Palpitaciones y taquicardia al subir escaleras.",
                "estado": "PENDIENTE",
            }
        )

        CitaMedica.objects.get_or_create(
            medico=medicos[0], # Medicina General
            fecha=anteayer,
            hora=time(12, 0),
            defaults={
                "paciente": pacientes[7], # Joaquín Gutiérrez
                "motivo_consulta": "Chequeo médico para certificado de estudios universitarios.",
                "estado": "CANCELADA",
                "notas_triaje": "Paciente comunicó cancelación telefónica por viaje.",
            }
        )

        self.stdout.write(self.style.SUCCESS("[OK] Citas médicas históricas, activas y canceladas generadas exitosamente."))
        self.stdout.write(self.style.SUCCESS("¡Base de datos de MediSync completamente enriquecida!"))
