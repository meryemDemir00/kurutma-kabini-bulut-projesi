Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$report = Join-Path $PSScriptRoot '241307039.docx'
$archivePath = Join-Path $PSScriptRoot '241307039-video-oncesi.zip'
$pngPath = Join-Path $PSScriptRoot 'figure2-clean.png'
$bmp = [System.Drawing.Bitmap]::new(1800, 1120)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::White)
$navy = [System.Drawing.Color]::FromArgb(23,52,91)
$edge = [System.Drawing.Color]::FromArgb(83,107,138)
$ink = [System.Drawing.Color]::FromArgb(41,56,79)
$fontTitle = [System.Drawing.Font]::new('Arial', 25, [System.Drawing.FontStyle]::Bold)
$fontHead = [System.Drawing.Font]::new('Arial', 17, [System.Drawing.FontStyle]::Bold)
$fontBody = [System.Drawing.Font]::new('Arial', 14)
$fontSmall = [System.Drawing.Font]::new('Arial', 12)
$pen = [System.Drawing.Pen]::new($edge, 4)
$pen.EndCap = [System.Drawing.Drawing2D.LineCap]::ArrowAnchor
$titleBrush = [System.Drawing.SolidBrush]::new($navy)
$bodyBrush = [System.Drawing.SolidBrush]::new($ink)
$fmt = [System.Drawing.StringFormat]::new()
$fmt.Alignment = [System.Drawing.StringAlignment]::Center
$fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
$g.DrawString('Kurutma Kabini Oturum Akışı', $fontTitle, $titleBrush, [System.Drawing.RectangleF]::new(0,20,1800,55), $fmt)

function Draw-Box($x,$y,$w,$h,$head,$lines,$fill) {
    $rect = [System.Drawing.Rectangle]::new($x,$y,$w,$h)
    $brush = [System.Drawing.SolidBrush]::new([System.Drawing.ColorTranslator]::FromHtml($fill))
    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $d = 26
    $path.AddArc($x,$y,$d,$d,180,90); $path.AddArc($x+$w-$d,$y,$d,$d,270,90)
    $path.AddArc($x+$w-$d,$y+$h-$d,$d,$d,0,90); $path.AddArc($x,$y+$h-$d,$d,$d,90,90); $path.CloseFigure()
    $g.FillPath($brush,$path); $g.DrawPath($pen,$path)
    $g.DrawString($head,$fontHead,$titleBrush,[System.Drawing.RectangleF]::new($x+10,$y+12,$w-20,38),$fmt)
    $body = [string]::Join("`n",$lines)
    $g.DrawString($body,$fontBody,$bodyBrush,[System.Drawing.RectangleF]::new($x+18,$y+54,$w-36,$h-62),$fmt)
    $brush.Dispose(); $path.Dispose()
}
function Draw-Arrow($x1,$y1,$x2,$y2,$label,$lx,$ly) {
    $g.DrawLine($pen,$x1,$y1,$x2,$y2)
    if ($label) { $g.DrawString($label,$fontSmall,$titleBrush,[System.Drawing.RectangleF]::new($lx-100,$ly-15,200,30),$fmt) }
}

Draw-Box 55 130 500 205 '1. Profil seçimi' @('100–220 cm boy aralığı','Uygun profil yoksa başlatma engellenir') '#eaf2ff'
Draw-Box 650 130 500 205 '2. Başlangıç' @('RESET, sıcaklık ve fan komutları','5 saniyelik geri sayım') '#fff5de'
Draw-Box 1245 130 500 205 '3. Oturum çalışıyor' @('POST /api/oturum ve KURUTMA_BASLAT','MQTT telemetrisi PostgreSQL veritabanına yazılır') '#e8f7ee'
Draw-Arrow 555 232 650 232 '' 0 0
Draw-Arrow 1150 232 1245 232 '' 0 0

Draw-Box 650 440 500 205 'Acil durdurma' @('ESTOP gönderilir ve oturum kapatılır','Fiziksel güvenlik devresi değildir','Sonrasında manuel sıfırlama gerekir') '#fff0f0'
Draw-Box 1245 440 500 205 '4. Normal çıkış' @('KURUTMA_DURDUR komutu gönderilir','Ücret hesaplanır ve oturum kapatılır') '#eaf2ff'
Draw-Arrow 1495 335 1495 440 'Kişi çıktı' 1600 385
Draw-Arrow 1320 335 1090 440 'Durdur / ESTOP' 1210 390

Draw-Box 650 760 500 205 '7. Geçmiş ve CSV' @('Kapanış kayıtları ve CSV dışa aktarımı','Normal veya acil kapanış sonrası erişilir') '#f3f7fc'
Draw-Box 1245 760 500 205 '5. Özet ve ödeme' @('Oturum özeti ve onay adımı gösterilir','Harici ödeme sağlayıcısı bağlı değildir') '#f2edff'
Draw-Arrow 900 645 900 760 'Kayıtlar' 985 700
Draw-Arrow 1495 645 1495 760 'Normal çıkış' 1600 700

Draw-Box 1245 1000 500 100 '6. Yeni kullanıcıya hazır' @('Onaydan sonra alanlar sıfırlanır ve RESET gönderilir') '#e8f7ee'
Draw-Arrow 1495 965 1495 1000 'Ödeme onayı' 1600 980

$bmp.Save($pngPath,[System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()

$tempDoc = Join-Path $PSScriptRoot 'docx-work'
if (Test-Path $tempDoc) { Remove-Item -LiteralPath $tempDoc -Recurse -Force }
[System.IO.Compression.ZipFile]::ExtractToDirectory($report,$tempDoc)
$mediaDir = Join-Path $tempDoc 'word\media'
$imgTarget = Join-Path $mediaDir 'image2.png'
if (-not (Test-Path $imgTarget)) { throw 'Raporun image2.png dosyası bulunamadı.' }
Copy-Item -LiteralPath $pngPath -Destination $imgTarget -Force
$newReport = Join-Path $PSScriptRoot '241307039-repaired.docx'
if (Test-Path $newReport) { Remove-Item -LiteralPath $newReport -Force }
[System.IO.Compression.ZipFile]::CreateFromDirectory($tempDoc,$newReport)
Move-Item -LiteralPath $newReport -Destination $report -Force
Remove-Item -LiteralPath $tempDoc -Recurse -Force

$zip = [System.IO.Compression.ZipFile]::Open($archivePath,[System.IO.Compression.ZipArchiveMode]::Update)
$entryName = '241307039_Teslim/kurutma-kabini-bulut-projesi/241307039.docx'
$old = $zip.GetEntry($entryName)
if ($old) { $old.Delete() }
$entry = $zip.CreateEntry($entryName,[System.IO.Compression.CompressionLevel]::Optimal)
$input = [System.IO.File]::OpenRead($report)
$output = $entry.Open()
$input.CopyTo($output); $output.Dispose(); $input.Dispose(); $zip.Dispose()
Write-Output "Updated report, ZIP and diagram: $archivePath"
