// opens the page after sign-in
(async () => {
  const box = h => main.innerHTML = `<div class="card" style="max-width:620px;margin:20px auto">${h}</div>`;
  try {
    me = await SP.start(); if (!me) return box(`<h1>🧮 दर विश्लेषण – Kane Nagar 25 HP पंप</h1><p>REMWO च्या Microsoft खात्याने sign in करा.</p><p class="mut">सुरक्षेसाठी App च्या वापराची नोंद ठेवली जाते: नाव, वेळ, IP पत्ता आणि केलेले काम.</p><button class="btn p" data-a="signin">Microsoft ने sign in करा</button>`);
    KNlog?.start(SP.raw, me, 'DSR DAR Analysis', VER); if (isAdm()) TABS.push(['log', '🛡️', ['प्रवेश नोंद', 'Access record']]);
    D = await SP.json('App Data/rate_analysis_data.json'); await mbLoad().catch(() => {}); draw();
  } catch (e) { box(`<h2>SharePoint शी जोडणी झाली नाही</h2><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">पुन्हा प्रयत्न करा</button>`); }
})();
