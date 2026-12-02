let lastImg = null;
function startCam() { document.getElementById('video-stream').src = '/api/falling/video_feed?t=' + Date.now(); }
async function stopCam() {
    document.getElementById('video-stream').src = '';
    try { await fetch('/api/falling/stop', { method: 'POST' }); } catch(e){}
}
async function switchMode(url) { await stopCam(); window.location.href = url; }

async function poll() {
    try {
        const res = await fetch('/api/falling/status');
        const data = await res.json();
        document.getElementById('frame-counter').textContent = `${data.consec_frames} / ${data.required_frames}`;
        document.getElementById('total-alerts').textContent = data.total_alerts;
        
        const badge = document.getElementById('status-badge');
        const pulse = document.getElementById('pulse-dot');
        const statusText = document.getElementById('detect-status');

        if (data.detected) {
            badge.textContent = 'CẢNH BÁO: TÉ NGÃ!';
            badge.className = 'status-badge alert';
            pulse.className = 'badge-pulse danger';
            statusText.textContent = 'Phát hiện ngã!';
            statusText.className = 'value danger';
        } else {
            badge.textContent = 'Đang giám sát an toàn';
            badge.className = 'status-badge';
            pulse.className = 'badge-pulse';
            statusText.textContent = 'Bình thường';
            statusText.className = 'value highlight';
        }

        if (data.last_saved_image && data.last_saved_image !== lastImg) {
            lastImg = data.last_saved_image;
            loadHist();
        }
    } catch(e){}
}

async function loadHist() {
    try {
        const res = await fetch('/api/falling/history');
        const data = await res.json();
        const grid = document.getElementById('history-grid');
        if (!data.images || data.images.length === 0) {
            grid.innerHTML = '<p class="history-note">Chưa có lịch sử.</p>';
            return;
        }
        grid.innerHTML = data.images.map(i => `
            <div class="history-item">
                <a href="${i.url}" target="_blank"><img src="${i.url}" alt="${i.filename}"></a>
                <div class="history-time">${i.time}</div>
            </div>
        `).join('');
    } catch(e){}
}

setInterval(poll, 600);
loadHist();