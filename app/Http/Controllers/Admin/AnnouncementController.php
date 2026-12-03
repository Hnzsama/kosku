<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AnnouncementAudience;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAnnouncementRequest;
use App\Http\Requests\Admin\UpdateAnnouncementRequest;
use App\Models\Announcement;
use App\Models\Room;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Announcement::class);

        $search = $request->string('search')->trim()->toString();
        $audience = $request->string('target_audience')->toString();

        $announcements = Announcement::query()
            ->with('createdBy:id,name')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($subQuery) use ($search): void {
                    $subQuery->where('title', 'like', "%{$search}%")
                        ->orWhere('body', 'like', "%{$search}%");
                });
            })
            ->when($audience !== '' && $audience !== 'all_filter', fn ($query) => $query->where('target_audience', $audience))
            ->orderByDesc('is_pinned')
            ->orderByDesc('published_at')
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('admin/announcements/index', [
            'announcements' => $announcements,
            'floors' => Room::query()->select('floor')->distinct()->orderBy('floor')->pluck('floor'),
            'rooms' => Room::query()->orderBy('code')->get(['id', 'code', 'floor']),
            'filters' => [
                'search' => $search,
                'target_audience' => $audience ?: 'all_filter',
            ],
        ]);
    }

    public function store(StoreAnnouncementRequest $request): RedirectResponse
    {
        Gate::authorize('create', Announcement::class);

        /** @var User $actor */
        $actor = $request->user();
        $audience = AnnouncementAudience::from($request->string('target_audience')->toString());

        Announcement::query()->create([
            'title' => $request->string('title')->toString(),
            'body' => $request->string('body')->toString(),
            'target_audience' => $audience,
            'target_meta' => $audience === AnnouncementAudience::All ? null : $request->input('target_meta'),
            'is_pinned' => $request->boolean('is_pinned'),
            'published_at' => now(),
            'created_by' => $actor->id,
        ]);

        return back()->with('success', 'Pengumuman berhasil dipublikasikan.');
    }

    public function update(UpdateAnnouncementRequest $request, Announcement $announcement): RedirectResponse
    {
        Gate::authorize('update', $announcement);

        $audience = AnnouncementAudience::from($request->string('target_audience')->toString());

        $announcement->update([
            'title' => $request->string('title')->toString(),
            'body' => $request->string('body')->toString(),
            'target_audience' => $audience,
            'target_meta' => $audience === AnnouncementAudience::All ? null : $request->input('target_meta'),
            'is_pinned' => $request->boolean('is_pinned'),
        ]);

        return back()->with('success', 'Pengumuman berhasil diperbarui.');
    }

    public function togglePin(Announcement $announcement): RedirectResponse
    {
        Gate::authorize('update', $announcement);

        $announcement->update(['is_pinned' => ! $announcement->is_pinned]);

        return back()->with('success', $announcement->is_pinned ? 'Pengumuman disematkan.' : 'Sematkan dilepas.');
    }

    public function destroy(Announcement $announcement): RedirectResponse
    {
        Gate::authorize('delete', $announcement);

        $announcement->delete();

        return back()->with('success', 'Pengumuman berhasil dihapus.');
    }
}
