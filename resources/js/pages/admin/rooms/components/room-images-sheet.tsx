import { router } from '@inertiajs/react';
import { ImagePlus, Images, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import RoomImageController from '@/actions/App/Http/Controllers/Admin/RoomImageController';
import { ImageCropperDialog } from '@/components/kosku/image-cropper-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import type { RoomItem } from '../types';

const MAX_IMAGES = 10;

export function RoomImagesSheet({
    room,
    onClose,
}: {
    room: RoomItem | null;
    onClose: () => void;
}) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [pendingFiles, setPendingFiles] = useState<File[]>([]);
    const [cropperOpen, setCropperOpen] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    if (!room) {
        return null;
    }

    const remaining = Math.max(0, MAX_IMAGES - room.images.length);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = Array.from(e.target.files ?? []).slice(0, remaining);
        e.target.value = '';
        if (selected.length === 0) {
            return;
        }
        setPendingFiles(selected);
        setCropperOpen(true);
    };

    const handleCroppedComplete = (croppedFiles: File[]) => {
        if (croppedFiles.length === 0) {
            return;
        }
        setUploading(true);
        router.post(
            RoomImageController.store.url(room.id),
            { images: croppedFiles },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => {
                    setUploading(false);
                    setPendingFiles([]);
                },
            },
        );
    };

    const handleDelete = (imageId: number) => {
        setDeletingId(imageId);
        router.delete(
            RoomImageController.destroy.url({ room: room.id, image: imageId }),
            {
                preserveScroll: true,
                onFinish: () => setDeletingId(null),
            },
        );
    };

    return (
        <>
            <Sheet
                open={room !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        onClose();
                    }
                }}
            >
                <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
                    <div className="flex h-full flex-col overflow-hidden">
                        <SheetHeader className="border-b px-6 py-5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Images className="size-4" />
                                    </div>
                                    <div>
                                        <SheetTitle>
                                            Foto Kamar {room.code}
                                        </SheetTitle>
                                        <SheetDescription className="mt-0.5">
                                            Maksimal 10 foto · Otomatis crop 3:2 &amp; konversi WebP (1200×800).
                                        </SheetDescription>
                                    </div>
                                </div>
                                <Badge variant="secondary">
                                    {room.images.length} / {MAX_IMAGES}
                                </Badge>
                            </div>
                        </SheetHeader>

                        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                className="hidden"
                                onChange={handleFileSelect}
                            />

                            {remaining > 0 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full border-dashed py-6"
                                    onClick={() =>
                                        fileInputRef.current?.click()
                                    }
                                    disabled={uploading}
                                >
                                    {uploading ? (
                                        <Spinner data-icon="inline-start" />
                                    ) : (
                                        <ImagePlus data-icon="inline-start" />
                                    )}
                                    {uploading
                                        ? 'Mengunggah & mengonversi ke WebP...'
                                        : `Pilih Foto untuk Di-crop & Upload (Sisa ${remaining})`}
                                </Button>
                            )}

                            {room.images.length === 0 ? (
                                <div className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed py-12 text-center">
                                    <Images className="size-8 text-muted-foreground/60" />
                                    <p className="text-sm font-medium">
                                        Belum ada foto kamar
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Tambahkan foto agar penghuni dapat melihat kondisi kamar.
                                    </p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 gap-3">
                                    {room.images.map((img, idx) => (
                                        <div
                                            key={img.id}
                                            className="group relative overflow-hidden rounded-lg border bg-muted"
                                        >
                                            <img
                                                src={img.url}
                                                alt={`Kamar ${room.code} #${idx + 1}`}
                                                className="aspect-[3/2] w-full object-cover"
                                            />
                                            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/60 px-2.5 py-1.5 text-[11px] text-white">
                                                <span>
                                                    {idx === 0
                                                        ? 'Utama'
                                                        : `Foto #${idx + 1}`}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleDelete(img.id)
                                                    }
                                                    disabled={
                                                        deletingId === img.id
                                                    }
                                                    className="inline-flex items-center gap-1 rounded bg-destructive/90 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-destructive"
                                                >
                                                    <Trash2 className="size-3" />
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <SheetFooter className="border-t bg-muted/20 px-6 py-4 sm:flex-row sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onClose}
                            >
                                Tutup
                            </Button>
                        </SheetFooter>
                    </div>
                </SheetContent>
            </Sheet>

            <ImageCropperDialog
                files={pendingFiles}
                open={cropperOpen}
                onOpenChange={setCropperOpen}
                onComplete={handleCroppedComplete}
            />
        </>
    );
}
