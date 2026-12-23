CREATE TABLE "Tablecloth" (
    "id" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "shade" TEXT,
    "swatch" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    CONSTRAINT "Tablecloth_pkey" PRIMARY KEY ("id")
);