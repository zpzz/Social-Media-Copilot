/**
 * Copyright (c) Andy Zhou. (https://github.com/iszhouhua)
 *
 * This source code is licensed under the GPL-3.0 license found in the
 * LICENSE file in the root directory of this source tree.
 */

export default defineBackground(() => {
    // 给小红书 CDN 请求补 Referer，避免防盗链 403
    browser.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [1001],
        addRules: [{
            id: 1001,
            priority: 1,
            action: {
                type: 'modifyHeaders',
                requestHeaders: [
                    { header: 'Referer', operation: 'set', value: 'https://www.xiaohongshu.com/' },
                    { header: 'Origin', operation: 'set', value: 'https://www.xiaohongshu.com' },
                ],
            },
            condition: {
                urlFilter: '||xhscdn.com',
                resourceTypes: ['xmlhttprequest', 'image', 'media', 'other'],
            },
        }],
    }).catch((error) => {
        console.warn('[dnr] updateDynamicRules failed', error);
    });

    onMessage('openPopup', () => {
        return browser.action.openPopup();
    });

    onMessage('openTaskDialog', ({ data, sender }) => {
        return sendMessage('openTaskDialog', data, sender.tab?.id);
    });

    onMessage('fetch', ({ data, sender }) => {
        return browser.scripting.executeScript({
            target: {
                tabId: sender.tab?.id!
            },
            world: "MAIN",
            // @ts-ignore
            func: (data) => window.fetch(data.url, data).then(res => res.json()).catch(() => null),
            args: [data]

        }).then(res => res?.[0]?.result);
    });

    onMessage('mnsv2', ({ data, sender }) => {
        return browser.scripting.executeScript({
            target: {
                tabId: sender.tab?.id!
            },
            world: "MAIN",
            func: (a,b,c) => {
                // @ts-ignore
                return window["mnsv2"](a,b,c);
            },
            args: data

        }).then(res => res?.[0]?.result as any);
    });

    onMessage('download', async ({ data }) => {
        const { url, filename } = data;
        if (!url) {
            throw new Error('empty download url');
        }
        // 只接受本地 blob/data，避免再对 CDN 直链调用 downloads（会触发「无法从网站上提取文件」）
        if (!url.startsWith('blob:') && !url.startsWith('data:')) {
            throw new Error('remote url is not allowed in downloads.download');
        }
        return browser.downloads.download({ url, filename });
    });
});