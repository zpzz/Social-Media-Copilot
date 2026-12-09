import { split } from "lodash";

export type ParsePostUrlResult = {
    id: string;
    source: string;
    token: string;
    href: string;
}

export type ParseAuthorUrlResult = {
    id: string;
    href: string;
}

export async function parseAuthorUrl(url: URL): Promise<ParseAuthorUrlResult> {
    const pattern: RegExp = /^[a-zA-Z0-9]{24}$/;
    const id = split(url.pathname, "/").reverse()[0];
    if (pattern.test(id)) {
        return { id, href: url.href };
    }
    throw new Error(`Invalid URL: ${url}`);
}

export async function parsePostUrl(url: URL): Promise<ParsePostUrlResult> {
    const urlStr = url.href;
    const id = split(url.pathname, "/").reverse()[0];
    if (!/^[a-zA-Z0-9]{24}$/.test(id)) {
        throw new Error(urlStr + '不是有效的笔记链接');
    }
    const token = url.searchParams.get("xsec_token");
    if (!token) {
        throw new Error(urlStr + '不包含xsec_token参数');
    }
    const source = url.searchParams.get("xsec_source");
    if (!source) {
        throw new Error(urlStr + '不包含xsec_source参数');
    }
    return { id, token, source, href: urlStr };
}

/** 无水印原图 CDN（bd 节点目前最稳） */
const IMAGE_CDN = "https://sns-img-bd.xhscdn.com";

/**
 * 从小红书图片 URL 中提取完整路径 token。
 * 旧实现只取最后一段 path，会丢掉 `1040g2sg.../` 等前缀，导致 CDN 403，
 * Chrome 再把错误页存成 .txt 并提示「无法从网站上提取文件」。
 */
function extractImageToken(raw: string): string {
    let path = "";
    if (raw.includes("xhscdn.com/")) {
        path = raw.split("xhscdn.com/")[1];
    } else if (raw.includes("ci.xiaohongshu.com/")) {
        path = raw.split("ci.xiaohongshu.com/")[1];
    } else {
        try {
            path = new URL(raw).pathname.replace(/^\//, "");
        } catch {
            return "";
        }
    }
    path = path.split("?")[0].split("!")[0].replace(/^\/+/, "");
    return path;
}

export function getImageCandidateUrls(imageInfo: XhsAPI.ImageInfo, format: string = "jpeg"): string[] {
    const raw = imageInfo.url_default || imageInfo.url || imageInfo.url_pre || "";
    const token = raw ? extractImageToken(raw) : "";
    const urls: string[] = [];
    // 优先用页面已能打开的原始地址，避免后台拼错 CDN 路径
    if (raw) {
        urls.push(raw);
    }
    if (token) {
        urls.push(`${IMAGE_CDN}/${token}?imageView2/format/${format}`);
        urls.push(`${IMAGE_CDN}/${token}`);
    }
    if (imageInfo.file_id) {
        urls.push(`${IMAGE_CDN}/${imageInfo.file_id}?imageView2/format/${format}`);
        urls.push(`${IMAGE_CDN}/${imageInfo.file_id}`);
    }
    if (imageInfo.trace_id) {
        urls.push(`${IMAGE_CDN}/${imageInfo.trace_id}?imageView2/format/${format}`);
    }
    return [...new Set(urls.filter(Boolean))];
}

export function getImageUrl(imageInfo: XhsAPI.ImageInfo, format: string = "jpeg") {
    return getImageCandidateUrls(imageInfo, format)[0] || "";
}


export function getVideoUrl(videoInfo: XhsAPI.VideoInfo) {
    const stream = videoInfo?.media?.stream;
    if (!stream) {
        return;
    }
    const candidates: Array<{ size?: number; master_url?: string; backup_urls?: string[] }> = [];
    for (const key of Object.keys(stream)) {
        const list = stream[key];
        if (Array.isArray(list)) {
            candidates.push(...list);
        }
    }
    if (!candidates.length) {
        return;
    }
    const best = candidates.sort((a, b) => (b?.size || 0) - (a?.size || 0))[0];
    return best.backup_urls?.[0] || best.master_url;
}