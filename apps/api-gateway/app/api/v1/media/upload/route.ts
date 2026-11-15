import { NextRequest, NextResponse } from 'next/server';
import { validateApiKey } from '@/lib/auth';
import path from 'path';
import fs from 'fs';

// Helper to determine message type from mime / extension
function determineType(ext: string, mime: string): 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO' {
    const lowerExt = ext.toLowerCase();
    const lowerMime = mime.toLowerCase();

    if (['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(lowerExt) || lowerMime.startsWith('image/')) {
        return 'IMAGE';
    }
    if (['.mp4', '.mov', '.3gp', '.mkv'].includes(lowerExt) || lowerMime.startsWith('video/')) {
        return 'VIDEO';
    }
    if (['.mp3', '.ogg', '.wav', '.m4a', '.aac'].includes(lowerExt) || lowerMime.startsWith('audio/')) {
        return 'AUDIO';
    }
    return 'DOCUMENT';
}

function getMimeType(ext: string): string {
    switch (ext.toLowerCase()) {
        case '.pdf': return 'application/pdf';
        case '.xlsx': return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        case '.xls': return 'application/vnd.ms-excel';
        case '.csv': return 'text/csv';
        case '.docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        case '.doc': return 'application/msword';
        case '.zip': return 'application/zip';
        case '.rar': return 'application/x-rar-compressed';
        case '.7z': return 'application/x-7z-compressed';
        case '.txt': return 'text/plain';
        case '.png': return 'image/png';
        case '.jpg':
        case '.jpeg': return 'image/jpeg';
        case '.webp': return 'image/webp';
        case '.gif': return 'image/gif';
        case '.mp4': return 'video/mp4';
        case '.mp3': return 'audio/mp3';
        case '.ogg': return 'audio/ogg';
        default: return 'application/octet-stream';
    }
}

export async function POST(req: NextRequest) {
    try {
        const authResult = await validateApiKey(req);
        if ('error' in authResult) {
            return NextResponse.json({ error: authResult.error }, { status: authResult.status });
        }

        const formData = await req.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return NextResponse.json({ error: 'Tidak ada file yang diunggah (field "file" kosong)' }, { status: 400 });
        }

        // Limit file size (50MB)
        const MAX_SIZE = 50 * 1024 * 1024;
        if (file.size > MAX_SIZE) {
            return NextResponse.json({ error: 'Ukuran file melebihi batas maksimal 50MB' }, { status: 400 });
        }

        const originalName = file.name || 'file';
        const ext = path.extname(originalName) || '.bin';
        const type = determineType(ext, file.type || '');
        const mimeType = file.type || getMimeType(ext);

        const safeFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${ext}`;

        // Ensure upload directory exists
        const uploadDir = path.join(process.cwd(), 'apps/api-gateway/public/uploads');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const targetPath = path.join(uploadDir, safeFileName);
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        fs.writeFileSync(targetPath, buffer);

        const fileUrl = `/uploads/${safeFileName}`;

        return NextResponse.json({
            success: true,
            url: fileUrl,
            fileName: originalName,
            fileSize: file.size,
            type,
            mimeType
        });

    } catch (error: any) {
        console.error('[API Media Upload] Error:', error);
        return NextResponse.json({ error: error.message || 'Gagal mengunggah file' }, { status: 500 });
    }
}
