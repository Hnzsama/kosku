<?php

namespace App\Services\Image;

use App\Models\Room;
use App\Models\RoomImage;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

class RoomImageService
{
    public const int TARGET_WIDTH = 1200;

    public const int TARGET_HEIGHT = 800;

    public const int MAX_IMAGES_PER_ROOM = 10;

    public function storeUploadedImage(Room $room, UploadedFile $file, int $sortOrder = 0): RoomImage
    {
        $raw = $file->getContent();
        if ($raw === '') {
            throw new RuntimeException('File gambar tidak dapat dibaca.');
        }

        $source = @imagecreatefromstring($raw);
        if (! $source instanceof GdImage) {
            throw new RuntimeException('Format gambar tidak didukung.');
        }

        $webpBinary = $this->resizeCropToWebp($source);
        imagedestroy($source);

        $path = "rooms/{$room->id}/".Str::uuid()->toString().'.webp';
        Storage::disk('public')->put($path, $webpBinary);

        return $room->images()->create([
            'path' => $path,
            'sort_order' => $sortOrder,
        ]);
    }

    public function deleteImage(RoomImage $image): void
    {
        if (Storage::disk('public')->exists($image->path)) {
            Storage::disk('public')->delete($image->path);
        }

        $image->delete();
    }

    public function createSeededRoomImage(Room $room, int $index, string $roomTypeName): RoomImage
    {
        $canvas = imagecreatetruecolor(self::TARGET_WIDTH, self::TARGET_HEIGHT);
        if (! $canvas instanceof GdImage) {
            throw new RuntimeException('Gagal membuat canvas GD.');
        }

        // Warm, distinct palette per photo index
        $palettes = [
            [[42, 64, 61], [230, 224, 212]],
            [[72, 54, 48], [238, 228, 214]],
            [[48, 58, 74], [225, 232, 240]],
        ];
        [$bgRgb, $accentRgb] = $palettes[($index - 1) % count($palettes)];

        $bgColor = imagecolorallocate($canvas, $bgRgb[0], $bgRgb[1], $bgRgb[2]);
        $accentColor = imagecolorallocate($canvas, $accentRgb[0], $accentRgb[1], $accentRgb[2]);
        $cardColor = imagecolorallocate($canvas, max(0, $bgRgb[0] - 12), max(0, $bgRgb[1] - 12), max(0, $bgRgb[2] - 12));

        if ($bgColor !== false) {
            imagefill($canvas, 0, 0, $bgColor);
        }
        if ($cardColor !== false) {
            imagefilledrectangle($canvas, 80, 80, self::TARGET_WIDTH - 80, self::TARGET_HEIGHT - 80, $cardColor);
        }
        if ($accentColor !== false) {
            imagerectangle($canvas, 80, 80, self::TARGET_WIDTH - 80, self::TARGET_HEIGHT - 80, $accentColor);
            imagestring($canvas, 5, 130, 340, "KOSKU RESIDENCE - KAMAR {$room->code}", $accentColor);
            imagestring($canvas, 4, 130, 385, strtoupper($roomTypeName)." | LANTAI {$room->floor} | FOTO #{$index}", $accentColor);
            imagestring($canvas, 3, 130, 430, '1200 x 800 px (WebP Standardized)', $accentColor);
        }

        ob_start();
        imagewebp($canvas, null, 85);
        $webpBinary = ob_get_clean();
        imagedestroy($canvas);

        if ($webpBinary === false) {
            throw new RuntimeException('Gagal mengonversi gambar ke WebP.');
        }

        $path = "rooms/{$room->id}/seed-{$index}-".Str::random(6).'.webp';
        Storage::disk('public')->put($path, $webpBinary);

        return $room->images()->create([
            'path' => $path,
            'sort_order' => $index - 1,
        ]);
    }

    private function resizeCropToWebp(GdImage $source): string
    {
        $srcWidth = imagesx($source);
        $srcHeight = imagesy($source);
        $targetRatio = self::TARGET_WIDTH / self::TARGET_HEIGHT;
        $srcRatio = $srcWidth / max(1, $srcHeight);

        if ($srcRatio > $targetRatio) {
            $cropHeight = $srcHeight;
            $cropWidth = (int) round($srcHeight * $targetRatio);
            $srcX = (int) floor(($srcWidth - $cropWidth) / 2);
            $srcY = 0;
        } else {
            $cropWidth = $srcWidth;
            $cropHeight = (int) round($srcWidth / $targetRatio);
            $srcX = 0;
            $srcY = (int) floor(($srcHeight - $cropHeight) / 2);
        }

        $dest = imagecreatetruecolor(self::TARGET_WIDTH, self::TARGET_HEIGHT);
        if (! $dest instanceof GdImage) {
            throw new RuntimeException('Gagal membuat kanvas gambar.');
        }

        imagealphablending($dest, false);
        imagesavealpha($dest, true);

        imagecopyresampled(
            $dest,
            $source,
            0,
            0,
            $srcX,
            $srcY,
            self::TARGET_WIDTH,
            self::TARGET_HEIGHT,
            max(1, $cropWidth),
            max(1, $cropHeight),
        );

        ob_start();
        imagewebp($dest, null, 85);
        $binary = ob_get_clean();
        imagedestroy($dest);

        if ($binary === false) {
            throw new RuntimeException('Gagal mengonversi gambar ke format WebP.');
        }

        return $binary;
    }
}
