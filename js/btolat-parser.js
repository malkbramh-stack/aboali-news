/* محلل صفحات مباريات btolat — مشترك بين المتصفح وسكربتات التحديث */
(function (root) {
  'use strict';

  function decode(s) {
    return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ');
  }

  function stripTags(s) {
    return decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  }

  function escAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function escHTML(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* "4:30 م" أو "16:30" → "16:30" (توقيت القاهرة) */
  function to24h(raw) {
    if (!raw) return '';
    const m = String(raw).trim().match(/^(\d{1,2}):(\d{2})\s*(ص|م)?$/);
    if (!m) return String(raw).trim();
    let h = +m[1];
    const mm = m[2];
    const mer = m[3];
    if (mer === 'م' && h < 12) h += 12;
    if (mer === 'ص' && h === 12) h = 0;
    return String(h).padStart(2, '0') + ':' + mm;
  }

  function normTeam(s) {
    return String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, ' ').trim();
  }

  function normStr(s) {
    return normTeam(s).toLowerCase();
  }

  function normKey(s) {
    return normStr(s).replace(/[^a-z0-9\u0621-\u064a]+/g, '');
  }

  function parseStatusRow(statusHtml, aTeam, bTeam) {
    const rows = statusHtml.split(/\n\s*\n/).map((r) => r.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[*#`>|]/g, ' ')).filter((r) => r.trim());
    let sc = null;
    let pen = null;
    let minute = null;
    let time = '';
    let status = 'upcoming';
    for (const r of rows) {
      if (/انتهت|انتهت المباراة|انتهت المباراة|المباراة منتهية|FT|انتهت/.test(r)) status = 'finished';
      else if (/مباشر|مباراة قيد|جارية/.test(r)) status = 'live';
      const penRow = r.trim().match(/^\s*(\d+)\s+(\d+)\s+(\d+)\s*-\s*(\d+)\s*$/);
      if (penRow) { pen = penRow[3] + '-' + penRow[4]; continue; }
      const numMatch = r.match(/(\d+)\s*[-–—]\s*(\d+)/);
      if (numMatch) {
        const nums = r.match(/\d+/g) || [];
        if (status === 'finished') {
          const first = [numMatch[1], numMatch[2]].map(Number);
          const rest = nums.slice(nums.indexOf(first[0])).map(Number).filter((n, i) => i > 0);
          sc = rest.length >= 2 ? [rest[0], rest[1]] : first;
        } else if (status === 'live') {
          sc = [Number(numMatch[1]), Number(numMatch[2])];
          const minM = r.match(/(\d+)\s*'/);
          if (minM) minute = Number(minM[1]);
        }
        continue;
      }
      const tM = r.trim().match(/^(\d{1,2}:\d{2}\s*(?:ص|م)?|\d{1,2}\s*:\s*\d{2})$/i);
      if (tM && !time) time = to24h(tM[1]);
      if (status === 'finished' && aTeam && bTeam && !sc) {
        const names = (r.match(/[^\d:]+/g) || []).map((s) => s.trim()).filter((s) => s && s.length > 2 && s !== '-' && s !== '—');
        const ha = names.findIndex((n) => normTeam(n) === normTeam(aTeam));
        const hb = names.findIndex((n) => normTeam(n) === normTeam(bTeam));
        if (ha >= 0 && hb >= 0 && ha !== hb) {
          const na = (r.match(/\d+/g) || []).map(Number);
          if (na.length >= 2) sc = [na[0], na[1]];
        }
      }
    }
    return { sc, pen, minute, time, status };
  }

  /* html: صفحة btolat اليومية؛ dateStr: YYYY-MM-DD (للروابط/التخزين) */
  function parseDay(html, dateStr) {
    const out = [];
    let league = '';
    const re = /^(##|###|\*\*)\s*([^#\*]+?)\s*(?:\*\*)?\s*$/gm;
    const lines = html.split('\n');
    let curLeague = '';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const hm = line.match(/^(?:#{1,6}|\*\*)\s*(.+?)\s*(?:\*\*)?\s*$/);
      if (hm) {
        const title = stripTags(hm[1]);
        if (title && title.length < 80 && !/مباشر|بث|جدول|النتائج|نتائج/.test(title)) curLeague = title;
        continue;
      }
      if (/^!\[/.test(line.trim())) continue;
      const linkM = line.match(/\[([^\]]+)\]\(([^)\s]+)\)/);
      if (!linkM || linkM[2].indexOf('/matches/details/') === -1) continue;

      const title = decode(linkM[1] || '').trim();
      const parts = title.split(/\s+و\s+/);
      let aTeam = parts[0] || '';
      let bTeam = parts.slice(1).join(' و ').trim();
      if (!bTeam) {
        const ta = line.match(/\/team\/\d+\/([^)\s]+)/);
        const teams = [];
        const reT = /\/team\/\d+\/[^)\s]+/g;
        let tm;
        while ((tm = reT.exec(line))) teams.push(tm[0]);
        const uniq = [...new Set(teams)];
        if (uniq.length >= 2) {
          const decodeSlug = (s) => { try { return decodeURIComponent(s.split('/').pop()); } catch (e) { return s.split('/').pop(); } };
          aTeam = decodeSlug(uniq[0]).replace(/[-_]+/g, ' ').trim();
          bTeam = decodeSlug(uniq[1]).replace(/[-_]+/g, ' ').trim();
        }
      }
      if (!aTeam || !bTeam || aTeam.length < 2 || bTeam.length < 2) continue;

      let block = '';
      for (let j = i + 1; j < Math.min(lines.length, i + 40); j++) {
        if (/^(?:#{1,6}|\*\*)\s*\S/.test(lines[j])) break;
        if (j > i + 1 && /\[([^\]]+)\]\(\/matches\/details\//.test(lines[j])) break;
        block += lines[j] + '\n';
      }

      const status = parseStatusRow(block, aTeam, bTeam);

      const chM = block.match(/(?:القناة|الناقل)\s*:\s*([^\n\*]+)/);
      const ch = chM ? stripTags(chM[1]).replace(/[*|]/g, '').trim() : '';

      const hrefM = linkM[2].match(/\/matches\/details\/([^/\s)]+)/);
      const u = hrefM ? 'https://www.btolat.com/matches/details/' + hrefM[1] : '';

      const t = status.time || '';

      out.push({ d: dateStr, lg: curLeague || league, h: aTeam, a: bTeam, t: t, s: status.status, sc: status.sc, pen: status.pen, mi: status.minute, ch: ch, u: u });
    }
    return out;
  }

  root.BtolatParser = { parseDay: parseDay, to24h: to24h, normTeam: normTeam, normStr: normStr, stripTags: stripTags, escAttr: escAttr, escHTML: escHTML };
})(typeof globalThis !== 'undefined' ? globalThis : this);
