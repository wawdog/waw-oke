# 🎵 Karaoke Web System (Waw-Oke)

ระบบคาราโอเกะออนไลน์ที่ทำงานแบบ **Real-time** ระหว่างหน้าจอ Player (PC/TV) และ Remote Control (Mobile) เชื่อมต่อกันด้วย Socket.io

---

## 🛠 Tech Stack
- **Frontend:** Vue.js 3 + Vite (แยก Components)
- **Backend:** Node.js + Express
- **Real-time:** Socket.io
- **Media Source:** YouTube Iframe API + `yt-search`
- **Runner:** Concurrently (รัน Front/Back พร้อมกันในคำสั่งเดียว)

---

## 📂 Project Structure
โครงสร้างไฟล์หลักของระบบ

```text
waw-oke/
├── package.json       # ตัวสั่งการหลัก (Concurrent Script)
├── client/            # ฝั่งหน้าเว็บ (Vue.js)
│   ├── src/components/
│   │   ├── SearchPanel.vue   # ฝั่งซ้าย: ค้นหา + QR (Desktop ตัวใหญ่)
│   │   ├── PlayerScreen.vue  # ฝั่งขวา: จอ YouTube + ตัววิ่ง
│   │   ├── QueueList.vue     # รายการคิวเพลง
│   │   └── MobileBar.vue     # แถบชื่อเพลงล่างสุด (เฉพาะมือถือ)
│   └── ...
└── server/            # ฝั่งหลังบ้าน (Node.js)
    └── index.js       # Logic ควบคุมคิวและ Socket
```
### 🚀 วิธีสั่งรันโปรเจกต์ (How to Run)
ไม่ต้องเปิด Terminal หลายจออีกต่อไป! เราตั้งค่าให้รันคำสั่งเดียวจบ

#### 1. ติดตั้ง (ทำครั้งแรก)
เปิด Terminal ที่โฟลเดอร์นอกสุด (waw-oke) แล้วรันคำสั่งติดตั้งให้ครบทุกโฟลเดอร์:

```bash
# ติดตั้งตัวรันหลัก
npm install

# ติดตั้งของ Server
cd server && npm install

# ติดตั้งของ Client
cd ../client && npm install

# หรือติดตั้งครั้งเดียว ไปที่โฟลเดอร์นอกสุด 
npm run install-all
```

#### 2. สั่งรัน (Start System)
กลับมาที่โฟลเดอร์นอกสุด แล้วพิมพ์คำสั่งเดียว:

```bash
npm run dev
```
*ระบบจะเปิดทั้ง Backend (Port 3000) และ Frontend (Port 5173) พร้อมกันทันที*

### 🎮 วิธีการใช้งาน (Usage)
#### 1. สำหรับเครื่องเล่น (Player / PC / TV)
หลังจากสั่งรันแล้ว ให้ดูใน Terminal จะเห็นบรรทัดที่เขียนว่า Network:

⚠️ สำคัญมาก: ให้เปิด Browser ด้วยลิงก์ Network (IP Address) เท่านั้น! ห้ามเข้าผ่าน localhost ไม่งั้น QR Code จะพาไปผิดที่

- หน้าจอ: จะแสดงผลแบบ "Desktop Mode" ตัวหนังสือใหญ่ ปุ่มใหญ่ สะใจวัยรุ่น

- QR Code: จะสร้างจาก IP ที่เราเข้าโดยอัตโนมัติ

#### 2. สำหรับมือถือ (Remote)
- สแกน QR Code บนหน้าจอคอม

- หน้าจอจะปรับเป็น "Mobile Mode" (ซ่อนจอวิดีโอ, ซ่อนปุ่มลบ, ซ่อน QR)

- Mobile Bar: ด้านล่างจะมีแถบชื่อเพลงวิ่งดุ๊กดิ๊ก 🎵 บอกสถานะเพลงปัจจุบัน

---

## 🔄 หลักการทำงาน (Workflow)

1. Connection: ทันทีที่เข้าเว็บ Socket จะเชื่อมต่อและ Sync ข้อมูลคิวเพลงให้ตรงกันทุกเครื่อง

2. Search: ค้นหาเพลงผ่าน yt-search (API ฟรี ไม่ต้องใช้ Key)

3. Queueing: * เมื่อกดเพิ่มเพลง มือถือส่ง event add-to-queue

    - Server บันทึกและกระจายคิวใหม่ (Broadcast) ให้ทุกจออัปเดตทันที

4. Playback:

    - PC คอยเช็คสถานะ YouTube Player

    - เมื่อเพลงจบ PC ส่ง play-next -> Server ตัดคิว -> ส่งเพลงใหม่กลับมาให้เล่นอัตโนมัติ


## 🛠 การแก้ไขปัญหา (Troubleshooting)
- มือถือเข้าไม่ได้: * เช็คว่ามือถือต่อ Wi-Fi วงเดียวกับคอมพิวเตอร์

    - เช็คว่า Firewall ของ Windows ไม่ได้บล็อก Node.js

- QR Code สแกนแล้วไม่ไป:

    - คุณอาจจะเปิดคอมด้วยลิงก์ `localhost` อยู่

    - วิธีแก้: ปิด tab แล้วเข้าใหม่ด้วยเลข IP (เช่น 192.168.1.109:5173)

- รันแล้วขึ้น `vite: command not found:`

    - โฟลเดอร์ `node_modules` อาจหายไป (จากการย้ายไฟล์ หรือแก้ Git)

    - วิธีแก้: เข้าไปที่ `cd client` แล้วพิมพ์ `npm install` ใหม่

- วิดีโอไม่เล่น (หมุนติ้วๆ):

    - ตรวจสอบ AdBlock ใน Browser (ส่วนใหญ่จะบล็อก YouTube Player) ให้ลองปิด AdBlock ของเว็บนี้ดู