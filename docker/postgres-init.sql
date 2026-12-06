CREATE TABLE IF NOT EXISTS oturumlar (
    oturum_id BIGSERIAL PRIMARY KEY,
    urun_adi TEXT NOT NULL,
    baslangic_zamani TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    bitis_zamani TIMESTAMPTZ,
    hedef_sicaklik NUMERIC(5, 2) NOT NULL CHECK (hedef_sicaklik BETWEEN 35 AND 54),
    hedef_nem NUMERIC(5, 2) NOT NULL DEFAULT 20,
    ucret_tl NUMERIC(8, 4) NOT NULL DEFAULT 0 CHECK (ucret_tl >= 0),
    odeme_durumu TEXT NOT NULL DEFAULT 'BEKLEMEDE',
    odeme_yontemi TEXT,
    durum TEXT NOT NULL CHECK (durum IN ('AKTIF', 'TAMAMLANDI'))
);

ALTER TABLE oturumlar
    ADD COLUMN IF NOT EXISTS ucret_tl NUMERIC(8, 4) NOT NULL DEFAULT 0;
ALTER TABLE oturumlar
    ADD COLUMN IF NOT EXISTS odeme_durumu TEXT NOT NULL DEFAULT 'BEKLEMEDE';
ALTER TABLE oturumlar
    ADD COLUMN IF NOT EXISTS odeme_yontemi TEXT;

CREATE TABLE IF NOT EXISTS telemetri (
    kayit_id BIGSERIAL PRIMARY KEY,
    oturum_id BIGINT NOT NULL REFERENCES oturumlar(oturum_id) ON DELETE CASCADE,
    kayit_zamani TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sicaklik NUMERIC(5, 2) NOT NULL,
    bagil_nem NUMERIC(5, 2) NOT NULL CHECK (bagil_nem BETWEEN 0 AND 100),
    fan_hizi INTEGER NOT NULL CHECK (fan_hizi BETWEEN 0 AND 100),
    guc_tuketimi NUMERIC(8, 2) NOT NULL CHECK (guc_tuketimi >= 0)
);

CREATE INDEX IF NOT EXISTS idx_telemetri_oturum_zaman
    ON telemetri (oturum_id, kayit_zamani DESC);
