// ──────────────────────────────────────────────
//  Shared data layer
// ──────────────────────────────────────────────

const SUPABASE_URL = 'https://pwsnathraktnfouscenx.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3c25hdGhyYWt0bmZvdXNjZW54Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIwMDkxMDIsImV4cCI6MjA5NzU4NTEwMn0.DpWuSPAPKFOkZj7Q_9wzO_J6Gzjvs2CULJSRYnqiHL8';

async function sbFetch(path, opts = {}) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    headers: {
      'apikey': SUPABASE_ANON,
      'Authorization': 'Bearer ' + SUPABASE_ANON,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation',
      ...opts.headers,
    },
    ...opts,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || json.error || 'Supabase error');
  return json;
}

const MAX_PER_SLOT = 8;

const TIME_SLOTS = [
  { id: 'A', label: '09:00 – 10:30' },
  { id: 'B', label: '10:30 – 12:00' },
  { id: 'C', label: '12:00 – 13:30' },
  { id: 'D', label: '13:30 – 15:00' },
  { id: 'E', label: '15:00 – 16:30' },
  { id: 'F', label: '16:30 – 18:00' },
  { id: 'G', label: '18:00 – 19:30' },
];

function generateCode() {
  return 'BRW' + Date.now().toString(36).toUpperCase().slice(-5);
}

async function createBooking(data) {
  const payload = {
    booking_code:     generateCode(),
    customer_name:    data.name,
    phone_number:     data.phone,
    booking_date:     data.date,
    time_slot:        getSlotLabel(data.slotId),
    guest_count:      data.guests,
    special_requests: data.note || null,
    status:           'Booked',
  };
  const [row] = await sbFetch('reservations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return row;
}

async function updateBookingStatus(id, status) {
  const [row] = await sbFetch(`reservations?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: status }),
  });
  return row;
}

// localStorage ยังใช้สำหรับ staff.html (availability check ฝั่ง client)
const DB_KEY = 'brewnara_bookings';
function getAllBookings()       { return JSON.parse(localStorage.getItem(DB_KEY) || '[]'); }
function saveBookings(list)    { localStorage.setItem(DB_KEY, JSON.stringify(list)); }
function getBookingsForSlot(dateStr, slotId) {
  return getAllBookings().filter(
    b => b.date === dateStr && b.slotId === slotId && b.status !== 'Cancelled' && b.status !== 'No-show'
  );
}

function getSlotLabel(slotId) {
  return TIME_SLOTS.find(s => s.id === slotId)?.label || slotId;
}

function formatDateTH(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

// Status labels
const STATUS_LABEL = {
  Booked:    { text: 'รอลูกค้า',    cls: 'status-booked'   },
  Arrived:   { text: 'เช็คอินแล้ว', cls: 'status-arrived'  },
  'No-show': { text: 'ไม่มาตามนัด', cls: 'status-noshow'   },
  Cancelled: { text: 'ยกเลิกแล้ว',  cls: 'status-cancelled'},
};
