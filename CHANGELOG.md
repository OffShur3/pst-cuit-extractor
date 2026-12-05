# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/)
y este proyecto adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.2.3] - 2026-12-05

### Corregido
- **Conexión de WhatsApp / Baileys (error `405 Connection Failure`):** Se incorporó `src/verifier/wa_version.js` para resolver dinámicamente la última versión vigente de WhatsApp Web (`fetchLatestWaWebVersion` con fallback a `fetchLatestBaileysVersion`) con caché local de 24 horas en `data/wa_web_version.json`. Se actualizaron `login_whatsapp.js`, `check_session.js` y `check_whatsapp_batch.js` para usar esa versión, invalidar el caché ante un rechazo `405` y cortar reintentos infinitos en segundo plano.
- **Modal de vinculación QR (`QRDialog`):** Se amplió la geometría de `380x450` a `400x500` para evitar que el botón **Cancelar** se recorte verticalmente, y se añadió el manejo de eventos `EVENT:ERROR:` para reflejar fallos de conexión en la interfaz y en el log en lugar de quedar bloqueado en *"Verificando sesión..."*.
- **Verificación de sesión activa:** Se ajustaron los timeouts de `check_session.js` (4 s → 6 s) y `is_whatsapp_session_alive` (6 s → 10 s) para dar margen a la consulta inicial de versión de WhatsApp Web.

### Agregado
- **Normalización CLI de etiquetas WhatsApp (`src/scripts/fix_wa_tags.py`):** Utilidad de consola para normalizar contactos con etiqueta `wa`.

---

## [1.2.2] - 2026-10-29

### Corregido
- **Empaquetado con PyInstaller:** Se incorporaron explícitamente `Pillow` (con `PIL._tkinter_finder`) y `openpyxl` en los binarios compilados de Linux y Windows (`build.yml`, `scripts/build_linux.sh` y `requirements.txt`).

---

## [1.2.1] - 2026-10-29

### Corregido
- **Sincronización con Atlion CRM:** Corrección del esquema de `additionalPhones` a lista de objetos (`[{"phone": ...}]`), fallback escalonado de 3 niveles y 5 reintentos con backoff ante errores HTTP `429` y `5xx`.

### Cambiado
- **Rendimiento de verificación y CRM:** Caché local para el mapa de contactos de Atlion y optimización del verificador Baileys con caché de teléfonos fijos y modo `cache_only`.

---

## [1.2.0] - 2026-10-28

### Agregado
- **Detección inteligente de teléfonos adicionales:** El sistema ahora compara todos los teléfonos presentes en el PST con los números ya existentes en Atlion CRM (`phone` y `additionalPhones`). Si el contacto ya existía pero el PST contiene números nuevos, se agregan automáticamente sin pisar la información previa.
- **Sincronización real con Atlion CRM (LeadConnector v2):** Nuevo botón en la UI `🚀 Subir Contactos a Atlion CRM (Producción)` y método `execute_production_sync` para dar de alta contactos nuevos y enriquecer los existentes directamente en la nube.
- **Categorización refinada de Tags para CRM:**
  - Nuevos registros: `["origen-base"]`.
  - Contactos que recuperan número principal faltante: `["telefono-recuperado"]`.
  - Contactos que incorporan números nuevos a los existentes: `["telefono-adicional"]`.
  - Estado de conectividad: `tiene-whatsapp`, `solo-telefono-fijo`, `tiene-fijo` y `sin-telefono`.
  - Preservación integral de tags preexistentes en la ficha del CRM mediante unión de conjuntos.

---

## [1.1.0] - 2026-09-29

### Cambiado
- **Modelo de datos granular:** Se abandonó la consolidación agregada por CUIT único. Ahora cada correo procesado genera un registro transaccional independiente (1 fila por correo) tanto en la base local como en Google BigQuery.
- **Normalización de CUIT:** El formato de CUIT pasó de la representación con guiones (`XX-XXXXXXXX-X`) a un formato numérico continuo de 11 dígitos (`20441769734`).
- **Desglose atómico de domicilios:** La dirección de instalación dejó de guardarse como cadena concatenada y pasó a dividirse en 7 columnas independientes: `calle`, `altura`, `piso`, `departamento`, `codigo_postal`, `localidad` y `provincia`.
- **Estrategia de carga en BigQuery:** Transición de sobreescritura total (`WRITE_TRUNCATE`) a cargas incrementales por lotes (`WRITE_APPEND`), manteniendo compatibilidad con BigQuery Sandbox (sin consultas DML).
- **Métrica temporal:** Se sustituyó el campo `ultimo_contacto` por `fecha_email`, conservando la fecha y hora original de recepción del mensaje.
- **Rediseño de interfaz gráfica:** La ventana principal de `CustomTkinter` se compactó a un formato flotante centrado de 500x580 px con distribución basada en tarjetas, reduciendo el consumo de espacio en pantalla.
- **Automatización de releases:** Se configuró el workflow de GitHub Actions para inyectar automáticamente el contenido de `CHANGELOG.md` en el cuerpo del Release oficial (`body_path`).

### Agregado
- **Campo de auditoría `mail_id`:** Incorporación de un identificador técnico único en la columna 19 para trazabilidad entre los registros de BigQuery y los correos originales de Outlook.
- **Mecanismo de idempotencia remoto:** Función `get_existing_mail_ids` que consulta los identificadores ya presentes en BigQuery antes de sincronizar, evitando duplicar registros ante reprocesamientos del mismo archivo o ingesta de múltiples PSTs.
- **Reseteo automático de sincronización:** Función `mark_all_unsynced` vinculada a `--reset-bq` para reactivar la sincronización local automáticamente si se recrea la tabla en la nube.

### Eliminado
- Tabla intermedia `consolidated_clients` y módulo de consolidación grupal por conjuntos.
- Columnas `asunto`, `message_id` y métricas agregadas como `total_tickets` en el esquema exportado a BigQuery.

---

## [1.0.0] - 2026-09-28

### Agregado
- Módulo extractor de correos PST (`PSTReader`) basado en enlaces nativos de `libpff-python`, con navegación recursiva de carpetas y bajo consumo de memoria.
- Función de decodificación adaptativa (`smart_decode`) con soporte para codificaciones Windows-1252, ISO-8859-1 y UTF-8 para preservar acentuación y caracteres del idioma español.
- Motor de análisis sintáctico por expresiones regulares (`regex_engine`) orientado a tickets de alta e instalación de Posnet y Fiserv.
- Validación de CUITs argentinos mediante implementación del algoritmo de Módulo 11 oficial de AFIP.
- Persistencia local en SQLite con modo Write-Ahead Logging (WAL), caché ampliada y esquema relacional para auditoría de tickets individuales y consolidación de clientes.
- Sistema de puntos de control (`checkpointing`) para permitir la pausa y reanudación ordenada del procesamiento ante cortes de energía o cierre de aplicación.
- Módulo de unificación acumulativa (`consolidate_clients`) que consolida terminales, teléfonos, códigos MC, localidades y razones sociales por CUIT único.
- Integración con Google BigQuery (`BigQuerySyncManager`) basada en operaciones por lotes (`LoadJob` con disposición `WRITE_TRUNCATE`), compatible con la capa gratuita (Sandbox) sin necesidad de sentencias DML.
- Interfaz gráfica compacta con estética moderna utilizando `CustomTkinter`, soporte para temas claros y oscuros, barra de progreso porcentual, contadores dinámicos y log de eventos.
- Ejecución asíncrona de la lógica de negocio mediante hilos de trabajo (`threading.Thread`) para evitar el bloqueo del bucle de eventos de la GUI.
- Scripts de utilidad interna en `src/scripts/` para diagnóstico estructural de carpetas PST, inspección de cuerpos crudos y reseteo de esquemas en BigQuery.
- Script de automatización de compilación local para plataformas Linux (`scripts/build_linux.sh`).
- Pipeline de integración continua en GitHub Actions (`.github/workflows/build.yml`) con compilación matricial para Windows (`.exe`) y Linux en calidad de artefactos de prueba descargables.

### Seguridad
- Configuración defensiva en `.gitignore` para bloquear la indexación involuntaria de credenciales GCP (`service_account.json`), respaldos de correo corporativo (`.pst`), bases SQLite intermedias y artefactos de compilación (`dist/`, `build/`).
