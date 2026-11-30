# Mi Presupuesto Mensual — Plan de Implementación

Dashboard financiero personal de una sola pantalla diseñado para visualizar de forma inmediata y clara el presupuesto mensual, el total gastado, el saldo disponible (`Saldo disponible = Presupuesto mensual − Gastos registrados`), la evolución diaria de los gastos durante el mes y los 5 movimientos más recientes en pesos colombianos (COP).

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Todas las decisiones principales de diseño y alcance fueron confirmadas con tus respuestas y alineadas estrictamente con las exclusiones solicitadas (sin botón de registrar gasto, sin cuentas bancarias, sin tarjetas, sin perfil ni notificaciones).

- **Estilo visual confirmado**: Claro editorial minimalista con acentos esmeralda sobre lienzo neutro limpio.
- **Visualización diaria confirmada**: Gráfico de barras diarias interactivo para los 30 días del mes en curso (Noviembre 2026).
- **Escenario financiero inicial confirmado**: Presupuesto mensual simulado de `$2.500.000 COP` con un saldo disponible saludable y datos realistas de Colombia.
- **Coherencia matemática garantizada**: La suma exacta de todas las barras diarias del mes coincidirá al peso con el `Total gastado`, garantizando que la regla `Saldo disponible = Presupuesto mensual − Gastos registrados` sea 100 % verificable en pantalla.

---

## 1. Overview & Core Concept

- **Qué hace**: Presenta en una vista única de Dashboard la salud financiera del mes en pesos colombianos (COP), destacando cuánto dinero tenía disponible la persona al inicio del mes, cuánto ha gastado hasta la fecha, cuánto le queda disponible, cómo se distribuyeron sus gastos día a día y cuáles fueron sus últimos 5 movimientos.
- **Público objetivo**: Personas en Colombia que buscan claridad inmediata sobre su presupuesto mensual sin distracciones bancarias, formularios complejos ni menús innecesarios.
- **Valor principal**: Comprensión visual en menos de 3 segundos mediante jerarquía tipográfica editorial, cifras tabulares alineadas y un gráfico diario interactivo respaldado por datos consistentes.

---

## 2. User Experience & Visual Design

### Flujo Principal del Usuario

1. **Lectura inmediata (Encabezado y Resumen Financiero)**: Al abrir la aplicación, el usuario identifica el título **Mi Presupuesto Mensual** junto al periodo vigente (**Noviembre 2026**) y visualiza de inmediato el **Saldo disponible** como ancla visual dominante, acompañado por el **Presupuesto mensual** (`$2.500.000 COP`) y el **Total gastado**.
2. **Progreso del mes**: Justo debajo de las cifras principales, una barra de progreso bicolor con etiquetas explícitas de texto muestra el porcentaje gastado frente al porcentaje disponible para evitar depender únicamente del color.
3. **Exploración del gráfico de barras diarias**: El usuario puede pasar el cursor o tocar cualquier barra del mes para consultar en un tooltip flotante la fecha exacta, el gasto total de ese día en formato `$XX.XXX COP` y la categoría predominante. Además, contará con un selector segmentado de categorías (`Todas`, `Alimentación`, `Transporte`, `Servicios públicos`, `Ropa y compras personales`, `Entretenimiento y ocio`) para resaltar o filtrar el comportamiento diario por rubro.
4. **Revisión de últimos movimientos**: En la sección inferior o lateral derecha, el usuario consulta la lista de los **5 gastos más recientes** con su monto formateado, categoría con icono minimalista y fecha.

### Identidad Visual y Tema

- **Dirección estética**: Editorial financiero contemporáneo, limpio, sereno y de alta confianza — sin ruido visual, sin insignias tipo cápsula en metadatos estáticos y sin tarjetas anidadas dentro de tarjetas.
- **Paleta de colores (regla 60-30-10)**:
  - **60 % Lienzo neutro**: Blanco cálido/frío limpio (`#F8FAFC`) como fondo general de la pantalla.
  - **30 % Superficies estructurales**: Tarjetas planas en blanco puro (`#FFFFFF`) con bordes finos de 1 px (`#E2E8F0`) y tipografía en pizarra profunda (`#0F172A`) y gris pizarra (`#475569`).
  - **10 % Acento esmeralda**: Verde esmeralda (`#059669` y `#10B981`) reservado exclusivamente para el saldo disponible, la barra de porcentaje disponible, el estado activo de filtros y el realce de barras seleccionadas. El gasto acumulado utiliza tonos neutros pizarra (`#334155` / `#CBD5E1`) para mantener serenidad visual.
- **Tipografía y jerarquía**:
  - **Títulos y marca**: `Plus Jakarta Sans` con `text-wrap: balance` para evitar palabras huérfanas.
  - **Cuerpo y etiquetas**: `DM Sans` en pesos Regular (400) y SemiBold (600) para lectura limpia en escritorio y móvil.
  - **Cifras monetarias y fechas**: `JetBrains Mono` / `tabular-nums` obligatorio en todos los montos (`$2.500.000 COP`), porcentajes y ejes del gráfico para alineación vertical perfecta.
- **Iconografía**: Iconos lineales limpios (`lucide-react`) asociados únicamente a las 5 categorías de gasto (`Alimentación`, `Transporte`, `Servicios públicos`, `Ropa y compras personales`, `Entretenimiento y ocio`) y a indicadores semánticos discretos, evitando emojis saturados o puntos decorativos animados.

### Composición y Diseño Responsive

- **Escritorio (1440 px)**: Contenedor centrado amplio (`max-w-6xl`), encabezado limpio de una sola fila (marca a la izquierda y periodo a la derecha, sin botones prohibidos ni iconos de perfil/notificaciones), bloque superior de resumen financiero con el saldo disponible protagonista, y grilla inferior equilibrada con el gráfico de barras diarias (~65 % del ancho) y el panel de los 5 últimos movimientos (~35 % del ancho).
- **Móvil (< 768 px)**: Apilamiento vertical limpio con separación generosa, barras diarias legibles con desplazamiento o densidad adaptativa y áreas táctiles mínimas de `44 px` para los botones de filtro y la selección de días.
- **Movimiento y micro-interacciones**: Transiciones sutiles (`<= 200 ms`) en barras al filtrar por categoría y en tooltips al inspeccionar un día, respetando `prefers-reduced-motion`.

---

## 3. Key Product Decisions & Trade-Offs

- **Decisión 1 — Datos diarios totalmente reconciliados con el resumen**:
  - *Enfoque elegido*: Construir un conjunto de datos simulados realista para los 30 días de noviembre (entre `$0` en días sin gasto y valores entre `$8.500 COP` y `$185.000 COP` en días activos) cuya suma total sea exactamente el `Total gastado` (`$1.395.000 COP` sobre un presupuesto de `$2.500.000 COP`, dejando `$1.105.000 COP` disponibles, equivalentes al `44,2 %` disponible vs. `55,8 %` gastado).
  - *Por qué*: Transmite rigor financiero real frente a clientes o inversionistas; cualquier persona que sume los gastos verá coherencia absoluta.
  - *Alternativa descartada*: Usar números aleatorios desconectados entre el resumen y el gráfico.

- **Decisión 2 — Gráfico de barras SVG propio y ligero con tooltip interactivo**:
  - *Enfoque elegido*: Implementar un gráfico de barras diarias en SVG/HTML accesible e interactivo con soporte de teclado, hover, clic/tap en móvil y filtro segmentado por categoría, sin depender de librerías pesadas de gráficos.
  - *Por qué*: Garantiza precisión total en el formato colombiano (`$125.000 COP`), cero desbordamientos en móvil, transiciones limpias y control total sobre el diseño minimalista esmeralda.
  - *Alternativa descartada*: Librerías externas rígidas que dificultan el formato de moneda COP y el estilo editorial.

- **Decisión 3 — Cumplimiento estricto de exclusiones ("No incluir")**:
  - *Enfoque elegido*: Omitir por completo botones de "Registrar Gasto", módulos bancarios, tarjetas, ingresos extras, transferencias, inversiones, recomendaciones de IA, campanas de notificaciones, configuraciones, avatares de perfil y planes de suscripción.
  - *Por qué*: Mantiene el foco absoluto en la claridad del saldo disponible mensual según el requerimiento del usuario.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Diagrama de Arquitectura y Componentes

```text
┌────────────────────────────────────────────────────────────────────┐
│                    Datos Simulados en COP (Nov 2026)               │
│  · Presupuesto fijo: $2.500.000 COP                                │
│  · Serie diaria (30 días) por categoría + 5 movimientos recientes   │
│  · Utilidad de formato monetario colombiano ($X.XXX.XXX COP)       │
└─────────────────────────────────┬──────────────────────────────────┘
                                  │
                                  ▼
┌────────────────────────────────────────────────────────────────────┐
│                  Estado React en el Cliente (Dashboard)            │
│  · selectedCategory: 'todas' | Categoría                           │
│  · activeDay: día seleccionado/inspeccionado en gráfico            │
│  · Cálculos derivados: totalGastado, saldoDisponible, % avance     │
└───────┬─────────────────────────┬──────────────────────────┬───────┘
        │                         │                          │
        ▼                         ▼                          ▼
┌───────────────┐       ┌──────────────────┐       ┌─────────────────┐
│ Encabezado    │       │ Resumen Mensual  │       │ Cuerpo Principal│
│ · Título App  │       │ · Saldo dispon.  │       │ ┌─────────────┐ │
│ · Mes activo  │       │ · Presupuesto    │       │ │ Gráfico de  │ │
│   (Nov 2026)  │       │ · Total gastado  │       │ │ Barras Día  │ │
└───────────────┘       │ · Barra progreso │       │ │ + Filtro Cat│ │
                        │   (% gastado vs  │       │ └─────────────┘ │
                        │    % disponible) │       │ ┌─────────────┐ │
                        └──────────────────┘       │ │ 5 Últimos   │ │
                                                   │ │ Movimientos │ │
                                                   │ └─────────────┘ │
                                                   └─────────────────┘
```

### Modelo de Datos y Estado

- **Presupuesto**: Valor base mensual de `2500000` (COP).
- **Categorías**:
  - `Alimentación`
  - `Transporte`
  - `Servicios públicos`
  - `Ropa y compras personales`
  - `Entretenimiento y ocio`
- **Gasto diario (`DailyExpense`)**: Cada día del 1 al 30 contiene fecha, monto total del día y desglose de registros por categoría (por ejemplo, valores individuales entre `$8.500` y `$185.000 COP` como almuerzo ejecutivo, recarga de transporte público, recibo de energía o compra en supermercado).
- **Últimos 5 movimientos**: Se derivan directamente de los 5 registros cronológicamente más recientes del conjunto de datos (del 27 al 30 de noviembre), mostrando monto en COP, categoría y fecha legible.

### Mapeo de Interacciones

- **Selección de categoría en la barra segmentada**: Actualiza `selectedCategory`, recalcula las alturas de las 30 barras diarias mostrando el gasto de esa categoría por día (y actualiza el subtotal de esa categoría encima del gráfico sin alterar la claridad del resumen mensual global).
- **Hover o clic/tap en una barra diaria**: Actualiza `activeDay` para fijar o mostrar la tarjeta de detalle del día con la fecha completa, monto exacto en `$X.XXX COP` y concepto/categoría del gasto.
- **Formato de moneda centralizado**: Función dedicada que utiliza separador de miles con punto (`.`) y sufijo explícito `COP` (ej. `$2.500.000 COP`, `$125.000 COP`, `$38.500 COP`).
