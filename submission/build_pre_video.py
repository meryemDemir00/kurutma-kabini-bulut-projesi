from __future__ import annotations

import math
from io import BytesIO
from pathlib import Path, PurePosixPath
from zipfile import ZIP_DEFLATED, ZipFile

from docx import Document
from PIL import Image, ImageDraw, ImageFont


SOURCE_ZIP = Path(r"C:\Users\merde\OneDrive\Desktop\kurutma-kabini-bulut-projesi.zip")
SOURCE_REPORT = Path("submission/241307039-v2-source.docx")
OUTPUT_ZIP = Path("submission/241307039-video-oncesi.zip")
OUTPUT_REPORT = Path("submission/241307039.docx")


def update_report() -> None:
    doc = Document(SOURCE_REPORT)

    def replace_paragraph(paragraph, text: str) -> None:
        if paragraph.runs:
            paragraph.runs[0].text = text
            for run in paragraph.runs[1:]:
                run._element.getparent().remove(run._element)
        else:
            paragraph.add_run(text)

    for paragraph in doc.paragraphs:
        if paragraph.text.startswith("1. BAŞLA"):
            replace_paragraph(paragraph, (
                "1. BAŞLA\n"
                "2. Kullanıcı boyunu (100–220 cm) al ve Kısa/Orta/Uzun Boy profili ile önerilen sıcaklık ve fan değerlerini eşle.\n"
                "3. Geçerli profil seçilmemişse oturum başlatmayı engelle.\n"
                "4. RESET, HEDEF_SICAKLIK ve FAN_GUCU komutlarını MQTT (kabin/komut) üzerinden simülatöre gönder.\n"
                "5. 5 saniyelik geri sayım sonunda POST /api/oturum ile AKTIF oturum oluştur ve KURUTMA_BASLAT komutunu yayınla.\n"
                "6. Simülatörün 2 saniyede bir ürettiği telemetriyi (kabin/telemetri) ingestor aracılığıyla PostgreSQL’e kaydet.\n"
                "7. Normal çıkışta KURUTMA_DURDUR gönder; ücreti hesaplayıp POST /api/oturum/bitir ile kaydet. Acil durdurmada ESTOP gönder ve oturumu kapat.\n"
                "8. Normal çıkışta oturum özeti ve ödeme adımını göster. Ödeme onayından sonra arayüz değerlerini başlangıç durumuna döndür ve RESET komutunu gönder.\n"
                "9. Oturum geçmişini arayüzden incele ve gerekirse CSV olarak dışa aktar.\n"
                "10. BİTİR"
            ))
        elif paragraph.text.startswith("Sistem doğrulama testleri"):
            replace_paragraph(paragraph, (
                "Sistem doğrulama testleri 5 Aralık 2026 tarihinde AWS EC2 bulut sanal makinesi ile Windows üzerindeki Docker Desktop ortamında gerçekleştirilmiştir. `docker compose up -d --build` ile altı servis (`kabin-frontend`, `kabin-api`, `kabin-ingestor`, `kabin-simulator`, `kabin-db`, `kabin-mqtt`) başlatılmış; web arayüzü HTTP 200 yanıtı vermiş ve `/api/durum` uç noktası PostgreSQL ile MQTT bağlantılarını `AKTIF` olarak bildirmiştir. Kısa Boy (158 cm) ve Orta Boy (178 cm) profilleriyle yapılan uçtan uca oturum testlerinde telemetri kayıtlarının veritabanına işlendiği, oturum sonlandırma adımında `TAMAMLANDI` durumu ile oturum ücretlerinin (2,25 TL ve 1,86 TL) veritabanına kaydedildiği ve CSV çıktısına aktarıldığı doğrulanmıştır. Arayüz tablosunda oturum durumu ve telemetri özeti görüntülenmiştir. Geçersiz sıcaklık/komut istekleri HTTP 422 ile reddedilmiş; sıfıra yakın/sıfır tutarlı eski deneme kayıtları veritabanından temizlenmiştir."
            ))
        elif paragraph.text.startswith("Bu çalışma kapsamında, AWS bulut ortamında"):
            replace_paragraph(paragraph, (
                "Bu çalışma kapsamında, AWS bulut ortamında çalışmak üzere tasarlanan Akıllı Kıyafet Kurutma Kabini Yönetim Sistemi; React/Nginx web arayüzü, FastAPI arka ucu, Eclipse Mosquitto MQTT broker’ı, Python simülatörü, ingestor servisi ve PostgreSQL veritabanı ile konteyner tabanlı bütüncül bir mimariye dönüştürülmüştür. Gerçekleştirilen testler; HTTP 80 üzerinden web erişiminin sağlandığını, mikroservislerin Docker iç ağında haberleştiğini, telemetri verilerinin ilişkisel veritabanında saklandığını ve oturum ücretlerinin veritabanı ile CSV çıktısına aktarıldığını göstermiştir. Oturum durumları ve telemetri özetleri web tablosunda görüntülenmektedir. İlerleyen çalışmalarda sisteme HTTPS/TLS şifrelemesi, rol tabanlı kimlik doğrulama, CloudWatch alarm entegrasyonu ve gerçek IoT sensör donanımı eklenerek üretim seviyesine geçiş hedeflenmektedir."
            ))

    image = Image.new("RGB", (2800, 1650), "white")
    draw = ImageDraw.Draw(image)
    regular = "C:/Windows/Fonts/arial.ttf"
    bold = "C:/Windows/Fonts/arialbd.ttf"
    navy, edge, text_color = "#17345b", "#536b8a", "#29384f"

    def font(size: int, is_bold: bool = False):
        return ImageFont.truetype(bold if is_bold else regular, size)

    draw.text((1400, 35), "Kurutma Kabini Oturum Akışı", font=font(52, True), fill=navy, anchor="mt")

    def box(x, y, w, h, title, lines, color="#f3f7fc"):
        draw.rounded_rectangle((x, y, x + w, y + h), radius=28, fill=color, outline=edge, width=5)
        draw.text((x + w / 2, y + 22), title, font=font(38, True), fill=navy, anchor="mt")
        for j, line in enumerate(lines):
            draw.text((x + w / 2, y + 88 + j * 48), line, font=font(29), fill=text_color, anchor="mt")

    def arrow(start, end, label="", label_position=None):
        draw.line((start, end), fill=edge, width=8)
        angle = math.atan2(end[1] - start[1], end[0] - start[0])
        length = 27
        draw.polygon(
            [
                end,
                (end[0] - length * math.cos(angle - 0.48), end[1] - length * math.sin(angle - 0.48)),
                (end[0] - length * math.cos(angle + 0.48), end[1] - length * math.sin(angle + 0.48)),
            ],
            fill=edge,
        )
        if label:
            position = label_position or ((start[0] + end[0]) / 2, (start[1] + end[1]) / 2 - 25)
            draw.text(position, label, font=font(27, True), fill=navy, anchor="mm", stroke_width=5, stroke_fill="white")

    box(70, 150, 760, 300, "1. Profil seçimi", ["100–220 cm boy aralığı", "Uygun profil yoksa başlatma engellenir"], "#eaf2ff")
    box(1010, 150, 760, 300, "2. Başlangıç", ["RESET, sıcaklık ve fan komutları", "5 saniyelik geri sayım"], "#fff5de")
    box(1950, 150, 760, 300, "3. Oturum çalışıyor", ["POST /api/oturum ve KURUTMA_BASLAT", "MQTT telemetrisi PostgreSQL’e yazılır"], "#e8f7ee")
    arrow((830, 300), (1010, 300))
    arrow((1770, 300), (1950, 300))
    box(1940, 640, 760, 300, "4. Normal çıkış", ["KURUTMA_DURDUR", "Ücreti hesapla, oturumu kapat"], "#eaf2ff")
    box(1030, 640, 760, 300, "Acil durdurma", ["ESTOP gönder ve oturumu kapat", "Fiziksel güvenlik devresi değildir", "Sonrasında manuel sıfırlama gerekir"], "#fff0f0")
    arrow((2330, 450), (2330, 640), "Kişi çıktı")
    # Route the emergency branch through the open center aisle so it does not
    # cross the normal exit path or overlap any labels.
    arrow((2050, 450), (1790, 560))
    draw.line(((1790, 560), (1410, 560), (1410, 640)), fill=edge, width=8)
    draw.polygon([(1410, 640), (1397, 613), (1423, 613)], fill=edge)
    draw.text((1600, 525), "Durdur / ESTOP", font=font(27, True), fill=navy, anchor="mm", stroke_width=5, stroke_fill="white")
    box(1940, 1040, 760, 240, "5. Özet ve ödeme", ["Oturum özeti ardından onay adımı", "Harici ödeme sağlayıcısı bağlı değildir"], "#f2edff")
    arrow((2320, 940), (2320, 1040), "Normal çıkış", (2440, 990))
    box(1940, 1380, 760, 220, "6. Yeni kullanıcıya hazır", ["Onaydan sonra alanları sıfırla", "RESET gönder, BEKLEME durumuna dön"], "#e8f7ee")
    arrow((2320, 1280), (2320, 1380), "Ödeme onayı", (2440, 1330))
    box(1030, 1040, 760, 240, "7. Geçmiş ve CSV", ["Kapanış kayıtları ve CSV dışa aktarımı", "Normal/acil kapanışlardan sonra erişilir"], "#f3f7fc")
    arrow((1410, 940), (1410, 1040), "Kayıtlar", (1510, 990))

    image_bytes = BytesIO()
    image.save(image_bytes, format="PNG", dpi=(300, 300))
    for shape in doc.inline_shapes:
        embed = shape._inline.graphic.graphicData.pic.blipFill.blip.embed
        related = doc.part.related_parts[embed]
        if related.partname.endswith("/image2.png"):
            related._blob = image_bytes.getvalue()
            break
    else:
        raise ValueError("Figure 2 image not found")
    for paragraph in doc.paragraphs:
        if paragraph.text.startswith("Şekil 2."):
            paragraph.runs[0].text = "Şekil 2. Oturum başlatma, normal/acil kapanış, ödeme onayı ve sıfırlama akışı."
            break
    doc.save(OUTPUT_REPORT)


def build_zip() -> None:
    env_example = Path("docker/.env.example").read_bytes()
    with ZipFile(SOURCE_ZIP) as source:
        members = source.infolist()
        with ZipFile(OUTPUT_ZIP, "w", ZIP_DEFLATED, compresslevel=7) as target:
            root = "241307039_Teslim/kurutma-kabini-bulut-projesi/"
            for info in members:
                name = info.filename
                if info.is_dir():
                    continue
                parts = PurePosixPath(name).parts
                if not parts or parts[0] != "kurutma-kabini-bulut-projesi":
                    continue
                rel = parts[1:]
                if any(part in {".git", "node_modules"} for part in rel):
                    continue
                if any(part.lower() in {".env", ".env.local", ".env.production"} for part in rel):
                    continue
                if len(rel) > 1 and rel[0] == "frontend" and rel[1] == "dist":
                    continue
                if name == "kurutma-kabini-bulut-projesi/docker/docker-compose.yml":
                    continue
                if PurePosixPath(name).name == ".gitkeep" or name.endswith("/build-hata.txt"):
                    continue
                if not rel:
                    continue
                archive_name = root + "/".join(rel)
                if name == "kurutma-kabini-bulut-projesi/README.md":
                    target.writestr(archive_name, Path("README.md").read_bytes())
                else:
                    target.writestr(archive_name, source.read(info))
            for info in members:
                name = info.filename
                if not info.is_dir() and name.startswith("ekler_ve_veri_setleri/"):
                    target.writestr(root + "ekler_ve_veri_setleri/" + name.split("/", 1)[1], source.read(info))
            target.writestr(root + "docker/.env.example", env_example)
            target.write(OUTPUT_REPORT, root + "241307039.docx")
            target.writestr("241307039_Teslim/video/", "")


if __name__ == "__main__":
    # The standalone report is the unchanged copy of the user's latest template.
    build_zip()
    with ZipFile(OUTPUT_ZIP) as archive:
        names = archive.namelist()
        assert archive.testzip() is None
        assert any(name.endswith("/241307039.docx") for name in names)
        assert any(name.endswith("/.env.example") for name in names)
        assert not any(PurePosixPath(name).name.lower() in {".env", ".env.local", ".env.production"} for name in names)
        assert not any("/node_modules/" in name or "/.git/" in name for name in names)
        print("OUTPUT", OUTPUT_ZIP.resolve())
        print("BYTES", OUTPUT_ZIP.stat().st_size, "UNCOMPRESSED", sum(i.file_size for i in archive.infolist()), "ENTRIES", len(names), "INTEGRITY", archive.testzip())
        print("DOCX", [name for name in names if name.lower().endswith(".docx")])
        print("ENV", [name for name in names if PurePosixPath(name).name.lower().startswith(".env")])
        print("VIDEO_FILES", [name for name in names if PurePosixPath(name).suffix.lower() in {".mp4", ".mov", ".mkv", ".webm", ".avi"}])
