// test-supabase.mjs  –  รัน: node test-supabase.mjs

const SUPABASE_URL  = 'https://pwsnathraktnfouscenx.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3c25hdGhyYWt0bmZvdXNjZW54Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIwMDkxMDIsImV4cCI6MjA5NzU4NTEwMn0.DpWuSPAPKFOkZj7Q_9wzO_J6Gzjvs2CULJSRYnqiHL8';

const HEADERS = {
  'apikey':        SUPABASE_ANON,
  'Authorization': 'Bearer ' + SUPABASE_ANON,
  'Content-Type':  'application/json',
  'Prefer':        'return=representation',
};

let passed = 0, failed = 0;

function ok(label)  { console.log(`  ✅  ${label}`); passed++; }
function fail(label, err) { console.log(`  ❌  ${label}\n      ${err}`); failed++; }

async function sbFetch(path, opts = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { ...HEADERS, ...opts.headers },
    ...opts,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  if (!res.ok) {
    const msg = json?.message || json?.error || json?.hint || text;
    throw Object.assign(new Error(msg), { status: res.status, body: json });
  }
  return json;
}

// ──────────────────────────────────────────────
//  TEST 1 – เชื่อมต่อ Supabase ได้
// ──────────────────────────────────────────────
async function testConnection() {
  console.log('\nTest 1: เชื่อมต่อ Supabase');
  try {
    const rows = await sbFetch('reservations?limit=1');
    ok(`GET /reservations สำเร็จ (ได้ ${rows.length} แถว)`);
  } catch (e) {
    fail('GET /reservations', e.message);
  }
}

// ──────────────────────────────────────────────
//  TEST 2 – INSERT จองใหม่
// ──────────────────────────────────────────────
async function testInsert() {
  console.log('\nTest 2: INSERT การจองใหม่');
  const payload = {
    booking_code:     'BRWTEST_' + Date.now().toString(36).toUpperCase(),
    customer_name:    'ทดสอบ ระบบ',
    phone_number:     '0812345678',
    booking_date:     '2026-07-01',
    time_slot:        '12:00 – 13:30',
    guest_count:      2,
    special_requests: null,
    status:           'Booked',
  };

  let insertedId = null;
  try {
    const [row] = await sbFetch('reservations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    insertedId = row?.id;
    ok(`INSERT สำเร็จ → id: ${row.id} | code: ${row.code}`);
    return insertedId;
  } catch (e) {
    fail(`INSERT ล้มเหลว (status ${e.status})`, e.message);
    if (e.body) console.log('      body:', JSON.stringify(e.body, null, 2));
    return null;
  }
}

// ──────────────────────────────────────────────
//  TEST 3 – SELECT คืนแถวที่เพิ่งจอง
// ──────────────────────────────────────────────
async function testSelect(id) {
  console.log('\nTest 3: SELECT แถวที่เพิ่งสร้าง');
  if (!id) { fail('ข้าม (INSERT ล้มเหลว)', ''); return; }
  try {
    const rows = await sbFetch(`reservations?id=eq.${id}`);
    if (rows.length === 1 && rows[0].booking_code.startsWith('BRWTEST_')) {
      ok(`SELECT สำเร็จ → name: ${rows[0].customer_name} | status: ${rows[0].status}`);
    } else {
      fail('SELECT คืนข้อมูลไม่ตรง', JSON.stringify(rows));
    }
  } catch (e) {
    fail('SELECT ล้มเหลว', e.message);
  }
}

// ──────────────────────────────────────────────
//  TEST 4 – PATCH อัปเดต status → Arrived
// ──────────────────────────────────────────────
async function testPatch(id) {
  console.log('\nTest 4: PATCH status → Arrived');
  if (!id) { fail('ข้าม (INSERT ล้มเหลว)', ''); return; }
  try {
    const [row] = await sbFetch(`reservations?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'Arrived' }),
    });
    if (row.status === 'Arrived') {
      ok(`PATCH สำเร็จ → status: ${row.status}`);
    } else {
      fail('PATCH คืน status ไม่ตรง', JSON.stringify(row));
    }
  } catch (e) {
    fail('PATCH ล้มเหลว', e.message);
  }
}

// ──────────────────────────────────────────────
//  TEST 5 – ลบ test row ออก (cleanup)
// ──────────────────────────────────────────────
async function testCleanup(id) {
  console.log('\nTest 5: DELETE แถวทดสอบ (cleanup)');
  if (!id) { fail('ข้าม', ''); return; }
  try {
    await sbFetch(`reservations?id=eq.${id}`, { method: 'DELETE' });
    ok('DELETE สำเร็จ – ล้างข้อมูลทดสอบแล้ว');
  } catch (e) {
    fail('DELETE ล้มเหลว', e.message);
  }
}

// ──────────────────────────────────────────────
//  RUN
// ──────────────────────────────────────────────
(async () => {
  console.log('━'.repeat(48));
  console.log('  Brewnara Coffee – Supabase Integration Test');
  console.log('━'.repeat(48));

  await testConnection();
  const id = await testInsert();
  await testSelect(id);
  await testPatch(id);
  await testCleanup(id);

  console.log('\n' + '━'.repeat(48));
  console.log(`  ผล: ✅ ${passed} passed  ❌ ${failed} failed`);
  console.log('━'.repeat(48) + '\n');

  process.exit(failed > 0 ? 1 : 0);
})();
