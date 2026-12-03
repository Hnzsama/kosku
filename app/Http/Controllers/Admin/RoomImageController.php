<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Room;
use App\Models\RoomImage;
use App\Services\Image\RoomImageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;

class RoomImageController extends Controller
{
    public function store(Request $request, Room $room, RoomImageService $imageService): RedirectResponse
    {
        Gate::authorize('update', $room);

        $existingCount = $room->images()->count();
        $remainingSlots = max(0, RoomImageService::MAX_IMAGES_PER_ROOM - $existingCount);

        if ($remainingSlots === 0) {
            return back()->with('error', 'Maksimal 10 gambar per kamar sudah tercapai.');
        }

        $validated = $request->validate([
            'images' => ['required', 'array', 'min:1', "max:{$remainingSlots}"],
            'images.*' => ['required', 'image', 'max:10240'],
        ], [
            'images.max' => "Sisa kuota gambar untuk kamar ini hanya {$remainingSlots} foto.",
            'images.*.image' => 'Semua file harus berupa gambar yang valid.',
            'images.*.max' => 'Ukuran setiap file maksimal 10 MB.',
        ]);

        /** @var list<UploadedFile> $files */
        $files = $validated['images'];
        $nextOrder = (int) ($room->images()->max('sort_order') ?? -1) + 1;

        foreach ($files as $file) {
            $imageService->storeUploadedImage($room, $file, $nextOrder++);
        }

        return back()->with('success', count($files).' foto kamar berhasil dikonversi ke WebP (1200×800) dan disimpan.');
    }

    public function destroy(Room $room, RoomImage $image, RoomImageService $imageService): RedirectResponse
    {
        Gate::authorize('update', $room);
        abort_unless($image->room_id === $room->id, 404);

        $imageService->deleteImage($image);

        return back()->with('success', 'Foto kamar berhasil dihapus.');
    }
}
