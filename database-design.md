# Database Design – Brewnara Coffee Reservation System
> Supabase (PostgreSQL) · อ้างอิงจาก SRS ระบบรับจองโต๊ะร้านกาแฟ

---

## ตารางที่ 1: `bookings` (การจองโต๊ะ)

ตารางหลักของระบบ เก็บทุกการจองที่ลูกค้าส่งเข้ามา

| Column | Type | Constraint | คำอธิบาย |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Primary key สร้างอัตโนมัติ |
| `code` | `text` | NOT NULL, UNIQUE | รหัสจอง เช่น `BRW4F2A1` แสดงให้ลูกค้าเก็บไว้ |
| `name` | `text` | NOT NULL | ชื่อผู้จอง |
| `phone` | `text` | NOT NULL | เบอร์โทรศัพท์ (ใช้ยืนยันตัวตน) |
| `date` | `date` | NOT NULL | วันที่จอง เช่น `2026-06-25` |
| `slot_id` | `text` | NOT NULL, FK → `time_slots.id` | รอบเวลาที่เลือก |
| `guests` | `integer` | NOT NULL, CHECK (1–8) | จำนวนผู้เข้าใช้บริการ |
| `note` | `text` | NULLABLE | หมายเหตุ / ความต้องการพิเศษ |
| `status` | `text` | NOT NULL, default `'Booked'` | `Booked` / `Arrived` / `No-show` / `Cancelled` |
| `created_at` | `timestamptz` | default `now()` | เวลาที่สร้างรายการ |
| `updated_at` | `timestamptz` | NULLABLE | เวลาที่แก้ไขล่าสุด (อัปเดตโดย Staff) |

### SQL สร้างตาราง
```sql
create type booking_status as enum ('Booked', 'Arrived', 'No-show', 'Cancelled');

create table bookings (
  id         uuid          primary key default gen_random_uuid(),
  code       text          not null unique,
  name       text          not null,
  phone      text          not null,
  date       date          not null,
  slot_id    text          not null references time_slots(id),
  guests     integer       not null check (guests between 1 and 8),
  note       text,
  status     booking_status not null default 'Booked',
  created_at timestamptz   not null default now(),
  updated_at timestamptz
);

-- Index เพื่อ query เร็วตาม date + slot
create index idx_bookings_date_slot on bookings (date, slot_id);
create index idx_bookings_status    on bookings (status);
```

### ข้อมูลตัวอย่าง 5 แถว

| id | code | name | phone | date | slot_id | guests | note | status | created_at |
|---|---|---|---|---|---|---|---|---|---|
| `a1b2-...` | `BRW4F2A1` | สมชาย ใจดี | `0812345678` | `2026-06-25` | `C` | 3 | — | `Booked` | `2026-06-21 09:14:00+07` |
| `c3d4-...` | `BRW9K7B3` | มาลี สุขใจ | `0898765432` | `2026-06-25` | `C` | 2 | ต้องการเก้าอี้เด็ก | `Arrived` | `2026-06-21 10:02:00+07` |
| `e5f6-...` | `BRWX1C9P` | วิชัย รักดี | `0641234567` | `2026-06-26` | `E` | 4 | — | `Booked` | `2026-06-21 11:30:00+07` |
| `g7h8-...` | `BRW2M5QR` | นภา ทองแดง | `0771122334` | `2026-06-24` | `B` | 1 | แพ้นม | `No-show` | `2026-06-20 15:45:00+07` |
| `i9j0-...` | `BRWZ8DT6` | ประยุทธ์ ดาวใส | `0929988776` | `2026-06-23` | `F` | 6 | โต๊ะใหญ่ ใกล้หน้าต่าง | `Cancelled` | `2026-06-19 08:55:00+07` |

---

## ตารางที่ 2: `time_slots` (รอบเวลา)

ตาราง config เก็บรอบเวลาและความจุของแต่ละรอบ แก้ไขได้โดยไม่ต้องแตะโค้ด

| Column | Type | Constraint | คำอธิบาย |
|---|---|---|---|
| `id` | `text` | PK | ตัวอักษรสั้น เช่น `A`, `B`, … `G` |
| `label` | `text` | NOT NULL | ข้อความแสดงผล เช่น `09:00 – 10:30` |
| `start_time` | `time` | NOT NULL | เวลาเริ่มรอบ |
| `end_time` | `time` | NOT NULL | เวลาสิ้นสุดรอบ |
| `capacity` | `integer` | NOT NULL, default `8` | จำนวนที่นั่งสูงสุดต่อรอบ |
| `is_active` | `boolean` | NOT NULL, default `true` | เปิด/ปิดรอบนี้ชั่วคราว |

### SQL สร้างตาราง
```sql
create table time_slots (
  id         text     primary key,
  label      text     not null,
  start_time time     not null,
  end_time   time     not null,
  capacity   integer  not null default 8,
  is_active  boolean  not null default true
);
```

### ข้อมูลตัวอย่าง 5 แถว (จาก 7 รอบทั้งหมด)

| id | label | start_time | end_time | capacity | is_active |
|---|---|---|---|---|---|
| `A` | `09:00 – 10:30` | `09:00` | `10:30` | `8` | `true` |
| `B` | `10:30 – 12:00` | `10:30` | `12:00` | `8` | `true` |
| `C` | `12:00 – 13:30` | `12:00` | `13:30` | `8` | `true` |
| `D` | `13:30 – 15:00` | `13:30` | `15:00` | `8` | `true` |
| `E` | `15:00 – 16:30` | `15:00` | `16:30` | `6` | `true` |

---

## คำแนะนำ: หน้าเว็บควรอ่าน/เขียนข้อมูลอย่างไร

### หน้า `booking.html` — ฝั่งลูกค้า

| การกระทำ | ตาราง | Operation | Query ตัวอย่าง |
|---|---|---|---|
| โหลดรอบเวลาทั้งหมด | `time_slots` | `SELECT` | `select * from time_slots where is_active = true order by start_time` |
| เช็คจำนวนคนที่จองในรอบ | `bookings` | `SELECT + COUNT` | `select count(*) from bookings where date = $1 and slot_id = $2 and status not in ('Cancelled','No-show')` |
| บันทึกการจองใหม่ | `bookings` | `INSERT` | `insert into bookings (code, name, phone, date, slot_id, guests, note) values (...)` |

> **หมายเหตุ:** ควรใช้ Supabase **Row Level Security (RLS)** ให้ฝั่ง customer `INSERT` ได้อย่างเดียว ห้าม `UPDATE/DELETE` เอง

---

### หน้า `confirm.html` — แสดงผลหลังจอง

| การกระทำ | ตาราง | Operation | Query ตัวอย่าง |
|---|---|---|---|
| ดึงรายละเอียดการจองด้วยรหัส | `bookings` | `SELECT` | `select * from bookings where code = $1 limit 1` |

> ใช้ `sessionStorage` หรือ URL param ส่ง `code` มายังหน้านี้แทนการเก็บ `id` ตรงๆ เพื่อความปลอดภัย

---

### หน้า `staff.html` — Staff Dashboard

| การกระทำ | ตาราง | Operation | Query ตัวอย่าง |
|---|---|---|---|
| ดูคิวรายวัน | `bookings` + `time_slots` | `SELECT + JOIN` | `select b.*, t.label as slot_label from bookings b join time_slots t on t.id = b.slot_id where b.date = $1 order by t.start_time, b.created_at` |
| เช็คอินลูกค้า | `bookings` | `UPDATE` | `update bookings set status = 'Arrived', updated_at = now() where id = $1` |
| กด No-show | `bookings` | `UPDATE` | `update bookings set status = 'No-show', updated_at = now() where id = $1` |
| ยกเลิกการจอง | `bookings` | `UPDATE` | `update bookings set status = 'Cancelled', updated_at = now() where id = $1` |
| นับสถิติรายวัน | `bookings` | `SELECT + GROUP BY` | `select status, count(*) from bookings where date = $1 group by status` |

> Staff ควรผ่าน Supabase Auth (email/password) และใช้ RLS แยก policy ว่า authenticated user เท่านั้นถึง `UPDATE` ได้

---

## สรุป RLS Policy แนะนำ

```sql
-- ลูกค้าทั่วไป: จองได้อย่างเดียว
create policy "customer_insert" on bookings
  for insert with check (true);

create policy "customer_read_own" on bookings
  for select using (true); -- หรือ จำกัดด้วย code/phone

-- Staff: อ่านและแก้ไขสถานะได้ทั้งหมด
create policy "staff_all" on bookings
  for all using (auth.role() = 'authenticated');
```

---

## ER Diagram (text)

```
time_slots               bookings
──────────               ────────────────────────────
id (PK)  ◄───────────── slot_id (FK)
label                    id (PK)
start_time               code (UNIQUE)
end_time                 name
capacity                 phone
is_active                date
                         guests
                         note
                         status  → enum: Booked | Arrived | No-show | Cancelled
                         created_at
                         updated_at
```
