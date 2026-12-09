import type { TaskDownloadOption } from "./task";

async function fetchAsBlob(url: string): Promise<Blob> {
    const res = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "origin-when-cross-origin",
    });
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("text/html") || contentType.includes("text/plain")) {
        throw new Error(`Invalid content-type: ${contentType}`);
    }
    const blob = await res.blob();
    if (!blob.size) {
        throw new Error("empty body");
    }
    return blob;
}

async function resolveBlob(option: TaskDownloadOption): Promise<Blob> {
    const { url, fallbackUrls = [] } = option;
    if (!url) {
        throw new Error("empty url");
    }
    if (url.startsWith("blob:") || url.startsWith("data:")) {
        const res = await fetch(url);
        return res.blob();
    }

    const candidates = [url, ...fallbackUrls].filter(Boolean);
    let lastError: unknown;
    for (const candidate of candidates) {
        try {
            return await fetchAsBlob(candidate);
        } catch (error) {
            lastError = error;
        }
    }
    throw lastError instanceof Error ? lastError : new Error("下载资源失败");
}

function blobToDataUrl(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error || new Error("read blob failed"));
        reader.readAsDataURL(blob);
    });
}

function triggerAnchorDownload(blob: Blob, filename: string) {
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    // <a download> 不支持子目录，只保留文件名
    a.download = filename.includes("/") ? filename.split("/").pop()! : filename;
    a.href = objectUrl;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

/**
 * 在内容脚本上下文下载媒体：
 * 1) 扩展权限拉取为 Blob（可跨域，并带上页面来源）
 * 2) 转成 data URL 交给 chrome.downloads（内容脚本 blob: 后台访问不到）
 * 3) 失败则回退页面 <a download>
 */
export async function downloadMediaFile(option: TaskDownloadOption): Promise<void> {
    const blob = await resolveBlob(option);

    // 过大时走锚点下载，避免 data URL 撑爆消息通道/内存
    if (blob.size > 20 * 1024 * 1024) {
        triggerAnchorDownload(blob, option.filename);
        return;
    }

    try {
        const dataUrl = await blobToDataUrl(blob);
        await sendMessage("download", {
            filename: option.filename,
            url: dataUrl,
        });
    } catch (error) {
        console.warn("[download] chrome.downloads failed, fallback to anchor", error);
        triggerAnchorDownload(blob, option.filename);
    }
}
