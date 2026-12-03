export type AnnouncementAudienceValue = 'all' | 'floor' | 'specific_rooms';

export type RoomTargetOption = {
    id: number;
    code: string;
    floor: number;
};

export type AnnouncementItem = {
    id: number;
    title: string;
    body: string;
    target_audience: AnnouncementAudienceValue;
    target_meta: {
        floors?: number[];
        room_ids?: number[];
    } | null;
    is_pinned: boolean;
    published_at: string | null;
    created_by?: {
        id: number;
        name: string;
    } | null;
};

export type AnnouncementFilters = {
    search?: string;
    target_audience?: string;
    page?: number;
};

export const AUDIENCE_LABELS: Record<AnnouncementAudienceValue, string> = {
    all: 'Semua Penghuni',
    floor: 'Lantai Tertentu',
    specific_rooms: 'Kamar Tertentu',
};
