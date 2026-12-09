import { getImageCandidateUrls, getVideoUrl } from "./parse-url";

function toImageDownloadOption(filename: string, imageInfo: XhsAPI.ImageInfo): TaskDownloadOption | null {
    const [url, ...fallbackUrls] = getImageCandidateUrls(imageInfo);
    if (!url) return null;
    return { filename, url, fallbackUrls };
}

export function getPostMedias(noteCard: XhsAPI.NoteCard, mediaTypes: string[] = []): TaskDownloadOption[] {
    if (!mediaTypes.length) return [];
    const list: TaskDownloadOption[] = [];
    const name = `${noteCard.note_id}/` + getSafeFilename(noteCard.title || noteCard.desc || '无内容');
    if (noteCard.type === 'video') {
        if (mediaTypes.includes('video')) {
            const videoUrl = getVideoUrl(noteCard.video);
            if (videoUrl) {
                list.push({
                    filename: `${name}.mp4`,
                    url: videoUrl,
                });
            }
        }
        if (mediaTypes.includes('cover')) {
            const value = noteCard.image_list?.[0];
            if (value) {
                const option = toImageDownloadOption(`${name}.jpg`, value);
                if (option) list.push(option);
            }
        }
    } else if (mediaTypes.includes('video')) {
        noteCard.image_list?.forEach(
            (value, index) => {
                const option = toImageDownloadOption(`${name}-图${index + 1}.jpg`, value);
                if (option) list.push(option);
                if (value.live_photo) {
                    for (const key of Object.keys(value.stream || {})) {
                        const live = value.stream?.[key]?.[0];
                        const liveUrl = live?.backup_urls?.[0] || live?.master_url;
                        if (liveUrl) {
                            list.push({
                                filename: `${name}-图${index + 1}.mp4`,
                                url: liveUrl,
                            });
                        }
                    };
                }
            },
        );
    }
    return list;
}



export function getCommentMedias(comment: XhsAPI.BaseComment): TaskDownloadOption[] {
    const medias: TaskDownloadOption[] = [];
    const name = `${comment.note_id}/${comment.id}/${getSafeFilename(comment.content || '无内容')}`;
    comment.pictures?.forEach((o, index) => {
        const option = toImageDownloadOption(`${name}-图${index + 1}.jpg`, o);
        if (option) medias.push(option);
    });
    return medias;
}
