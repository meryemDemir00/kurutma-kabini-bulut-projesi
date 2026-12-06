const UCRETSIZ_SURE_ESIGI_SN = 8;
const HIZMET_BEDELI_TL = 1.5;
const DAKIKA_BEDELI_TL = 0.35;
const BIRIM_KWH_FIYAT = 4.5;

export function hesaplaOturumUcreti(sureSnInput, ortGucWInput) {
  const sureSn = Math.max(0, Math.floor(Number(sureSnInput) || 0));
  const ortGucW = Math.max(0, Number(ortGucWInput) || 0);
  const ucretUygulanir = sureSn > UCRETSIZ_SURE_ESIGI_SN;
  const enerjiKwh = (ortGucW * (sureSn / 3600)) / 1000;
  const ucretlendirilenDakika = ucretUygulanir
    ? Math.max(1, Math.ceil(sureSn / 60))
    : 0;
  const hizmetBedeliTl = ucretUygulanir ? HIZMET_BEDELI_TL : 0;
  const kullanimBedeliTl = ucretlendirilenDakika * DAKIKA_BEDELI_TL;
  const enerjiBedeliTl = ucretUygulanir ? enerjiKwh * BIRIM_KWH_FIYAT : 0;

  return {
    ucretUygulanir,
    ucretlendirilenDakika,
    enerjiKwh,
    hizmetBedeliTl,
    kullanimBedeliTl,
    enerjiBedeliTl,
    tutarTl: hizmetBedeliTl + kullanimBedeliTl + enerjiBedeliTl,
  };
}
