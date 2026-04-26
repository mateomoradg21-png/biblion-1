# Biblion — Biblioteca Digital Escolar

Una plataforma de gestión del conocimiento para la escuela técnica ETTP N°478, construida con HTML, CSS, JavaScript vanilla y Supabase como backend completo.

## 🚀 Características

- **Sistema de Autenticación**: Registro y login de usuarios con roles (alumno, docente, moderador, admin)
- **Tres Módulos Principales**:
  - 📁 **Repositorio Escolar**: Trabajos prácticos, tareas, apuntes y exámenes por año y materia
  - 🧠 **Base de Conocimiento Técnico**: Tutoriales, guías y conceptos técnicos
  - 📖 **Biblioteca General**: Libros, artículos y recursos educativos gratuitos
- **Sistema de Moderación**: Aprobación de contenido por moderadores
- **Favoritos y Notificaciones**: Guardar contenido preferido y recibir actualizaciones
- **Buscador Global**: Búsqueda en tiempo real across todos los módulos
- **Panel de Administración**: Gestión de usuarios y estadísticas del sistema

## 🛠️ Stack Tecnológico

- **Frontend**: HTML5 + CSS3 + JavaScript ES6+ (vanilla)
- **Backend**: Supabase (PostgreSQL + Auth + Storage + Realtime)
- **Estilos**: CSS Grid, Flexbox, CSS Variables
- **Fuentes**: Google Fonts (Playfair Display, IBM Plex Sans)
- **Arquitectura**: Módulos ES6, routing por hash

## 📁 Estructura del Proyecto

```
biblion/
├── index.html              # Login / Registro
├── app.html                # Shell principal de la app
├── pages/
│   ├── repositorio.html
│   ├── conocimiento.html
│   ├── biblioteca.html
│   ├── favoritos.html
│   ├── moderacion.html
│   └── admin.html
├── css/
│   ├── main.css           # Estilos principales y layout
│   └── components.css     # Componentes reutilizables
├── js/
│   ├── supabase-client.js # Cliente de Supabase y utilidades
│   ├── auth.js            # Sistema de autenticación
│   ├── router.js          # Sistema de routing
│   ├── ui.js              # Utilidades de UI
│   ├── search.js          # Buscador global
│   ├── notifications.js   # Sistema de notificaciones
│   ├── repositorio.js     # Módulo repositorio
│   ├── conocimiento.js    # Módulo conocimiento
│   ├── biblioteca.js      # Módulo biblioteca
│   ├── favoritos.js       # Módulo favoritos
│   ├── moderacion.js      # Panel de moderación
│   └── admin.js           # Panel de administración
└── README.md
```

## 🗄️ Base de Datos

La aplicación utiliza las siguientes tablas en Supabase:

### Tablas Principales
- **profiles**: Perfiles de usuario (extiende auth.users)
- **categories**: Categorías de contenido por módulo
- **content_items**: Contenido central de los tres módulos
- **favorites**: Favoritos de usuarios
- **notifications**: Notificaciones del sistema
- **moderation_log**: Registro de acciones de moderación

### Políticas RLS
- **content_items**: Solo contenido aprobado es público
- **favorites**: Los usuarios solo ven sus propios favoritos
- **notifications**: Las notificaciones son privadas por usuario
- **profiles**: Todos pueden leer, solo el propio usuario y admin pueden editar

## 🔐 Roles y Permisos

| Rol | Permisos |
|-----|----------|
| **Alumno** | Ver contenido aprobado, subir contenido (pendiente), usar favoritos |
| **Docente** | Igual que alumno + puede subir contenido marcado como docente |
| **Moderador** | Puede aprobar/rechazar contenido, ver panel de moderación |
| **Admin** | Acceso total, puede cambiar roles de usuarios |

## 🚀 Instalación y Configuración

### 1. Clonar el Proyecto
```bash
git clone <repository-url>
cd biblion
```

### 2. Configurar Supabase
1. Crear un nuevo proyecto en [Supabase](https://supabase.com)
2. Ejecutar las migraciones SQL incluidas en el proyecto
3. Configurar los buckets de Storage: `repositorio` y `conocimiento`
4. Obtener las claves de API

### 3. Configurar Variables de Entorno
Editar `js/supabase-client.js` y actualizar las credenciales:
```javascript
const SUPABASE_URL = 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key';
```

### 4. Iniciar la Aplicación
La aplicación es estática, se puede servir con cualquier servidor web:

```bash
# Usando Python
python -m http.server 8000

# Usando Node.js
npx serve .

# O simplemente abrir index.html en el navegador
```

## 📱 Uso de la Aplicación

### Registro y Login
1. Acceder a `index.html`
2. Registrarse con email y contraseña
3. El rol por defecto es "alumno"
4. Los administradores pueden cambiar roles desde el panel de administración

### Subir Contenido
1. Hacer clic en "Subir Contenido" en el header
2. Completar el formulario según el módulo
3. El contenido queda en estado "pendiente" hasta aprobación
4. Los moderadores reciben notificaciones de nuevo contenido

### Moderación
1. Los usuarios con rol "moderador" o "admin" ven el panel de moderación
2. Pueden aprobar o rechazar contenido pendiente
3. Las notificaciones se envían automáticamente a los autores

### Favoritos y Búsqueda
1. Marcar contenido como favorito con el botón ❤️
2. Usar el buscador global en el header para encontrar contenido
3. Los favoritos se organizan por módulo en la sección correspondiente

## 🎨 Personalización

### Colores y Tema
Los colores se definen en `css/main.css` en las variables CSS:
```css
:root {
    --bg-primary: #0f0f13;
    --bg-secondary: #1a1a24;
    --accent-primary: #6C63FF;
    --accent-secondary: #38BDF8;
    /* ... */
}
```

### Fuentes
Las fuentes se configuran en el `<head>` de cada HTML:
```html
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">
```

### Responsive Design
La aplicación es fully responsive con breakpoints en:
- **Tablet**: 768px
- **Mobile**: 480px

## 🔧 Mantenimiento

### Backup de Datos
Supabase incluye backups automáticos, pero se recomienda:
1. Exportar datos periódicamente desde el dashboard
2. Documentar cambios en el schema
3. Mantener un registro de cambios de roles importantes

### Monitoreo
1. Revisar el dashboard de Supabase para métricas
2. Monitorear el uso de Storage
3. Vigilar el log de errores de autenticación

### Actualizaciones
1. Probar cambios en un entorno de desarrollo
2. Actualizar las migraciones SQL si se modifican tablas
3. Comunicar cambios importantes a los usuarios

## 🚀 Despliegue

### Opciones de Hosting
1. **Vercel/Netlify**: Ideal para hosting estático gratuito
2. **GitHub Pages**: Para proyectos open source
3. **Firebase Hosting**: Integración con Google services
4. **Supabase Hosting**: Todo en una plataforma

### Configuración de Producción
1. Usar variables de entorno para las credenciales
2. Habilitar HTTPS
3. Configurar dominio personalizado
4. Optimizar assets (CSS/JS minification)

## 🤝 Contribución

### Flujo de Trabajo
1. Fork del proyecto
2. Crear rama de feature
3. Hacer cambios con tests apropiados
4. Pull request con descripción clara

### Guía de Estilo
- Usar ES6+ modules
- Seguir convención de nombres camelCase
- Comentar código complejo
- Mantener componentes reutilizables

## 📄 Licencia

Este proyecto está licenciado bajo MIT License.

## 🆘 Soporte

### Issues Comunes
- **Error de autenticación**: Verificar credenciales de Supabase
- **Contenido no carga**: Revisar políticas RLS
- **Upload falla**: Verificar configuración de Storage buckets

### Contacto
- Para soporte técnico: abrir issue en GitHub
- Para cambios de rol: contactar administradores del sistema

---

**Biblion** — Construido con ❤️ para la comunidad educativa de ETTP N°478
