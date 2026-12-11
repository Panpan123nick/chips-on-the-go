# Draws the app icon (a red chip on green felt) and saves it in the sizes phones need.
# Run from the project folder:  powershell -ExecutionPolicy Bypass -File tools\make-icons.ps1
Add-Type -AssemblyName System.Drawing

function New-ChipIcon([int]$size, [string]$path) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

  # Felt background, lighter in the middle
  $rect = New-Object System.Drawing.Rectangle 0, 0, $size, $size
  $g.FillRectangle((New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#123a26'))), $rect)
  $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
  $glowPath.AddEllipse([int](-$size * 0.2), [int](-$size * 0.25), [int]($size * 1.4), [int]($size * 1.4))
  $glow = New-Object System.Drawing.Drawing2D.PathGradientBrush $glowPath
  $glow.CenterColor = [System.Drawing.ColorTranslator]::FromHtml('#2a6b47')
  $glow.SurroundColors = @([System.Drawing.ColorTranslator]::FromHtml('#123a26'))
  $g.FillRectangle($glow, $rect)

  # The chip, sized to stay inside the safe zone for rounded/masked icons
  $c = $size / 2.0
  $r = $size * 0.33
  $face = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#b3262d'))
  $cream = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#f2ece0'))
  $g.FillEllipse((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(70, 0, 0, 0))), [float]($c - $r), [float]($c - $r + $size * 0.02), [float]($r * 2), [float]($r * 2))
  $g.FillEllipse($face, [float]($c - $r), [float]($c - $r), [float]($r * 2), [float]($r * 2))

  # Six rim stripes
  $sw = $r * 2 * 0.13
  $sh = $r * 2 * 0.17
  for ($i = 0; $i -lt 6; $i++) {
    $state = $g.Save()
    $g.TranslateTransform([float]$c, [float]$c)
    $g.RotateTransform([float]($i * 60))
    $g.FillRectangle($cream, [float](-$sw / 2), [float](-$r), [float]$sw, [float]$sh)
    $g.Restore($state)
  }
  # Dashed inner ring and center
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(150, 242, 236, 224)), ([float]($r * 2 * 0.035))
  $pen.DashPattern = @(1.7, 1.4)
  $ri = $r * 0.66
  $g.DrawEllipse($pen, [float]($c - $ri), [float]($c - $ri), [float]($ri * 2), [float]($ri * 2))
  $rc = $r * 0.56
  $g.FillEllipse($face, [float]($c - $rc), [float]($c - $rc), [float]($rc * 2), [float]($rc * 2))

  # "C" for Chips in the middle
  $font = New-Object System.Drawing.Font 'Georgia', ([float]($r * 0.75)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.DrawString('C', $font, $cream, (New-Object System.Drawing.RectangleF 0, ([float]($size * 0.01)), $size, $size), $fmt)

  $g.Dispose()
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

$out = Join-Path $PSScriptRoot '..\docs\icons'
New-Item -ItemType Directory -Force $out | Out-Null
New-ChipIcon 512 (Join-Path $out 'icon-512.png')
New-ChipIcon 192 (Join-Path $out 'icon-192.png')
New-ChipIcon 180 (Join-Path $out 'apple-touch-icon.png')
Write-Output 'Icons written to docs\icons'
