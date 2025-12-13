# 🎵 Karaoke Web System Documentation

ระบบคาราโอเกะออนไลน์ที่ทำงานแบบ Real-time ระหว่างหน้าจอ Player (PC/TV) และ Remote Control (Mobile)

---

## 🛠 Tech Stack
- **Frontend:** Vue.js 3 (Composition API) + Vite
- **Backend:** Node.js + Express
- **Real-time Communication:** Socket.io
- **Media Source:** YouTube Iframe API + `yt-search`

---

## 🔄 System Workflow (Sequence Diagram)

แผนภาพแสดงลำดับการทำงานตั้งแต่การค้นหาเพลง จนถึงการเล่นเพลงบนหน้าจอ

```mermaid
sequenceDiagram
    autonumber
    participant Mobile as 📱 Mobile (Remote)
    participant Server as ☁️ Server (Node.js)
    participant Desktop as 🖥️ Desktop (Player)

    Note over Mobile, Desktop: Both devices connected via Socket.io

    rect rgb(30, 30, 40)
        Note right of Mobile: 1. Search Phase
        Mobile->>Server: HTTP GET /api/search?q=...
        Server-->>Mobile: Return Video List (JSON)
    end

    rect rgb(40, 50, 60)
        Note right of Mobile: 2. Add to Queue Phase
        Mobile->>Server: emit('add-to-queue', videoData)
        Server->>Server: Push to Global Queue Array
        
        par Broadcast Updates
            Server->>Mobile: emit('update-queue', newQueue)
            Server->>Desktop: emit('update-queue', newQueue)
        end
    end

    rect rgb(50, 40, 50)
        Note right of Desktop: 3. Playback Phase
        alt Player is Idle / Song Ended
            Desktop->>Server: emit('play-next')
            
            alt Queue has songs
                Server->>Server: Shift first song from Queue
                Server->>Desktop: emit('play-video', videoData)
                Server->>Mobile: emit('update-queue', remainingQueue)
                Desktop->>Desktop: YouTube Player Start 🎵
            else Queue is empty
                Server-->>Desktop: No action (Wait for songs)
            end
        end
    end
```
## 📝 คำอธิบายการทำงาน (Step-by-Step)
1. การเชื่อมต่อ (Connection)
ทันทีที่เปิดหน้าเว็บ ทั้ง Mobile และ Desktop จะเชื่อมต่อ Socket ไปที่ Server

Server จะส่งสถานะปัจจุบัน (Sync State) กลับมา เพื่อให้ข้อมูลคิวและเพลงที่เล่นอยู่ตรงกันทั้ง 2 ฝั่ง

2. การค้นหาเพลง (Search)
User พิมพ์ชื่อเพลงในมือถือ -> ยิง Request ไปที่ Server

Server ใช้ library yt-search ดึงข้อมูลจาก YouTube โดยตรง -> ส่งรายการกลับมาแสดงผลที่มือถือ

3. การเพิ่มเพลงเข้าคิว (Add to Queue)
เมื่อกดปุ่ม (+) มือถือจะส่ง event add-to-queue ไปหา Server

Server จะบันทึกเพลงลงตัวแปรกลาง (In-Memory Queue)

Server กระจายข้อมูลคิวใหม่ (Broadcast) ไปให้ ทุกเครื่อง อัปเดตหน้าจอพร้อมกันทันที

4. การเล่นเพลง (Playback)
Desktop (Player) มีหน้าที่ตรวจสอบสถานะตัวเอง (ผ่าน YouTube API)

เมื่อเพลงจบ หรือเริ่มเปิดโปรแกรม Desktop จะส่ง event play-next ไปบอก Server

Server จะตัดเพลงแรกออกจากคิว แล้วส่งรหัสวิดีโอ (Video ID) กลับมาที่ Desktop ผ่าน event play-video

YouTube Player บน Desktop เริ่มเล่นเพลงทันที 🎶

##🚀 วิธีสั่งรันโปรเจกต์ (How to Run)
1. เตรียมเครื่อง (Prerequisites)
ต้องติดตั้ง Node.js ในเครื่องก่อน

2. รันฝั่ง Server (Backend)
เปิด Terminal ช่องที่ 1 แล้วพิมพ์คำสั่ง:

``Bash

cd server
npm install  # (ทำครั้งแรกครั้งเดียว เพื่อลง library)
npm run start
Server จะทำงานที่ port 3000 (http://localhost:3000)
```
3. รันฝั่งหน้าเว็บ (Frontend)
เปิด Terminal ช่องที่ 2 (อย่าปิดช่องแรก) แล้วพิมพ์คำสั่ง:

```Bash

cd client
npm install  # (ทำครั้งแรกครั้งเดียว)
npm run dev -- --host

สำคัญ: ต้องเติม -- --host เพื่อให้มือถือเครื่องอื่นในวง Wi-Fi มองเห็นเครื่องเราได้
```
4. การใช้งาน
บนคอมพิวเตอร์ (Player):

ดู IP Address ของเครื่อง (เช่น `192.168.1.109`)

เปิด Browser เข้าไปที่: `http://192.168.1.109:5173`

จะเห็นหน้าจอ Player พร้อม QR Code

บนมือถือ (Remote):

สแกน QR Code บนจอคอม

หรือพิมพ์ URL เข้าโดยตรง: http://192.168.1.109:5173

จะเห็นหน้าจอ Remote สำหรับค้นหาเพลง

### ⚠️ การแก้ไขปัญหาเบื้องต้น (Troubleshooting)
มือถือเข้าไม่ได้: ตรวจสอบว่ามือถือและคอมต่อ Wi-Fi ชื่อเดียวกันหรือไม่ และตรวจสอบ Firewall

QR Code ไม่ขึ้น IP: ตรวจสอบไฟล์ src/composables/useKaraoke.js ว่าแก้ MY_IP ถูกต้องหรือไม่

วิดีโอไม่เล่น: ตรวจสอบ AdBlock ใน Browser อาจจะบล็อก YouTube Player ให้ลองปิด AdBlock ดู


---