<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Yunta — convenciones de UI (REGLAS ESTRICTAS)

- **NUNCA usar emojis** en la interfaz ni en el código de la app. Usar íconos (lucide-react) cuando se necesite un símbolo.
- **Tipografía: Plus Jakarta Sans** (configurada en `src/app/layout.tsx` como `--font-sans`). No cambiarla.
- **Colores de marca** (en `globals.css`): `primary` = verde petróleo (teal), `--brand-orange` = naranja. Mantenerlos; el usuario los aprobó.
