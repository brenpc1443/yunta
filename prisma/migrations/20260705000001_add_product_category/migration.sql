-- Tipo/categoría del producto (ej. "gas", "agua"). Agrupa el "prior" de cadencia
-- del motor: un producto nuevo/con pocas compras hereda el ritmo promedio de su
-- categoría (resuelve el arranque en frío). Aditiva y nullable: no toca datos
-- existentes.

ALTER TABLE "Product" ADD COLUMN "category" TEXT;
