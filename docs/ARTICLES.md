# Artículos

## Rutas y render

```text
/articulos/:slug
```

- Contenido MDX versionado.
- HTML prerenderizado por artículo.
- Title, description, canonical y Open Graph propios.
- 404 para slugs inexistentes.
- Borradores y placeholders no se publican como contenido real.

## Desktop

```text
┌───────────────────────────────────────────────┐
│ Título, categoría y descripción               │
├──────────────────────────┬────────────────────┤
│ Artículo                 │ Visual sticky      │
│ 65–75 caracteres aprox.  │ Imagen y frase     │
└──────────────────────────┴────────────────────┘
```

- Lectura a la izquierda.
- Visual a la derecha.
- El cambio de visual puede responder a la sección visible.
- No saltar scroll ni interrumpir lectura.
- El artículo sigue siendo comprensible si el visual no cambia o JavaScript falla.

## Mobile

- Una sola columna.
- Sin sticky lateral.
- Visuales integrados cerca de su sección.
- Sin texto comprimido por una grilla de dos columnas.

## Proyectos: caso de estudio

1. Contexto y problema.
2. Rol de Emilio.
3. Tecnologías y razones relevantes.
4. Decisiones y trade-offs.
5. Dificultades y soluciones.
6. Resultado demostrable.
7. Capturas, demo y repositorio autorizados.

No inventar métricas. Para RR. HH., explicar el significado de decisiones técnicas sin convertir el artículo en documentación de librería.

## Raíces y formación

- Contexto.
- Experiencia o aprendizaje.
- Influencia posterior.
- Proyectos relacionados.
- Reflexión personal clara.

No forzar estas historias al formato de caso de estudio ni transformar recuerdos en una lista de skills.

## Visuales y valores

La primera ubicación de imágenes/frases de valores es el panel del artículo. Incorporarlas también a la home es una decisión posterior y una feature separada.

Si se consideran imágenes de Frieren u otras obras:

- No asumir derechos de publicación.
- Confirmar licencia/autorización o usar arte propio, encargado o licenciado.
- Mantener frases importantes como texto HTML.
- Proveer alt útil o `alt=""` si son decorativas.
