# Socket.IO Events Documentation

Tài liệu này mô tả tất cả các sự kiện Socket.IO được sử dụng trong hệ thống Zalo Service.

## Mục lục
- [Sự kiện BE gửi về FE](#sự-kiện-be-gửi-về-fe)
- [Sự kiện FE gửi lên BE](#sự-kiện-fe-gửi-lên-be)
- [Authentication](#authentication)
- [User Thread Filter](#user-thread-filter)

---

## Sự kiện BE gửi về FE

### 1. `zalo:message`
**Mô tả:** BE gửi tin nhắn mới từ Zalo về FE khi có tin nhắn đến.

**Khi nào được emit:**
- Khi có tin nhắn mới từ Zalo (UserMessage hoặc GroupMessage)
- Được emit qua `SocketService.emitToUser()` trong `zalo.service.js`

**Cấu trúc data:**
```typescript
{
  message: {
    id: number,                    // ID của message trong database
    msg_type: string,              // Loại tin nhắn (ví dụ: 'chat.text', 'chat.sticker', etc.)
    d_name: string | null,         // Display name của tin nhắn
    is_self: boolean,              // true nếu là tin nhắn từ chính mình, false nếu từ người khác
    created_at: string,            // ISO timestamp khi message được tạo
    updated_at: string,            // ISO timestamp khi message được cập nhật
    content: any,                  // Nội dung tin nhắn (có thể là string, object, etc.)
    thread_id: string | null,      // Thread ID (user_id hoặc group_id)
    message_class: string,         // 'UserMessage' hoặc 'GroupMessage'
    uid_from: string | null,       // User ID của người gửi
    sender_info: {                 // Thông tin người gửi (nếu có)
      user_id: string,
      display_name: string | null,
      avatar: string | null,
      username: string | null,
      zalo_name: string | null
    } | null
  },
  timestamp: string                 // ISO timestamp khi event được emit
}
```

**Filter:**
- Event này được filter theo `user_thread` nếu socket có set `user_thread`
- Chỉ emit đến socket nếu `user_id` và `thread_id` của message khớp với filter

**Ví dụ:**
```javascript
socket.on('zalo:message', (data) => {
  console.log('New message:', data.message.content);
  console.log('From:', data.message.sender_info?.display_name);
  console.log('Thread:', data.message.thread_id);
});
```

---

### 2. `zalo:user-revoked`
**Mô tả:** BE thông báo cho FE khi một Zalo user bị revoked (session hết hạn hoặc bị xóa).

**Khi nào được emit:**
- Khi session của Zalo user hết hạn (detected qua `checkActiveSessions()`)
- Khi cookies không hợp lệ khi khởi tạo session từ database
- Được emit qua `SocketService.emitRevokedEvent()` trong `zalo.service.js`

**Cấu trúc data:**
```typescript
{
  user_id: string,                 // Zalo user ID bị revoked
  revoked_at: string,              // ISO timestamp khi user bị revoked
  message: string                   // Thông báo mô tả lý do revoked
}
```

**Filter:**
- Event này được filter theo `user_thread` nếu socket có set `user_thread`
- Chỉ emit đến socket nếu `user_id` bị revoked có trong filter

**Ví dụ:**
```javascript
socket.on('zalo:user-revoked', (data) => {
  console.log(`User ${data.user_id} has been revoked`);
  console.log('Reason:', data.message);
  // Có thể cần reload danh sách users hoặc thông báo cho user
});
```

---

### 3. `pong`
**Mô tả:** Response cho event `ping` từ FE để giữ kết nối.

**Khi nào được emit:**
- Khi FE gửi event `ping`

**Cấu trúc data:**
```typescript
// Không có data, chỉ là acknowledgment
```

**Ví dụ:**
```javascript
socket.on('pong', () => {
  console.log('Received pong from server');
});
```

---

### 4. `zalo:set-user-threads:success`
**Mô tả:** Response thành công khi FE set `user_thread` filter.

**Khi nào được emit:**
- Khi FE gửi event `zalo:set-user-threads` và validation thành công

**Cấu trúc data:**
```typescript
{
  success: true,
  message: string                   // "User threads updated successfully"
}
```

**Ví dụ:**
```javascript
socket.on('zalo:set-user-threads:success', (data) => {
  console.log('User threads updated:', data.message);
});
```

---

### 5. `zalo:set-user-threads:error`
**Mô tả:** Response lỗi khi FE set `user_thread` filter.

**Khi nào được emit:**
- Khi FE gửi event `zalo:set-user-threads` nhưng validation thất bại
- Khi có lỗi xảy ra trong quá trình xử lý

**Cấu trúc data:**
```typescript
{
  success: false,
  message: string                   // Mô tả lỗi
}
```

**Ví dụ:**
```javascript
socket.on('zalo:set-user-threads:error', (data) => {
  console.error('Error setting user threads:', data.message);
});
```

---

## Sự kiện FE gửi lên BE

### 1. `ping`
**Mô tả:** FE gửi ping để giữ kết nối với BE.

**Khi nào nên gửi:**
- Định kỳ (ví dụ: mỗi 30 giây) để giữ kết nối alive
- Trước khi gửi các event quan trọng để đảm bảo kết nối còn hoạt động

**Cấu trúc data:**
```typescript
// Không cần gửi data
```

**Response:**
- BE sẽ emit `pong` về FE

**Ví dụ:**
```javascript
// Gửi ping định kỳ
setInterval(() => {
  if (socket && socket.connected) {
    socket.emit('ping');
  }
}, 30000);
```

---

### 2. `zalo:set-user-threads`
**Mô tả:** FE gửi filter `user_thread` để BE chỉ emit các message phù hợp với filter.

**Khi nào nên gửi:**
- Khi user chọn xem threads của một hoặc nhiều Zalo users
- Khi user thay đổi filter threads
- Có thể gửi qua `handshake.auth.user_thread` khi connect, hoặc gửi event này sau khi connect

**Cấu trúc data:**
```typescript
{
  user_thread: Array<{
    user_id: string,                // Zalo user ID
    threads: string[]               // Array of thread IDs (user_id hoặc group_id)
                                   // Nếu threads = [], sẽ nhận tất cả threads của user_id đó
  }>
}
```

**Validation:**
- `user_thread` phải là array
- Mỗi item phải có:
  - `user_id`: string (required)
  - `threads`: array of strings (required)

**Response:**
- Success: `zalo:set-user-threads:success`
- Error: `zalo:set-user-threads:error`

**Ví dụ:**
```javascript
// Set filter để chỉ nhận message từ user_id "123456" và thread_id "789012"
socket.emit('zalo:set-user-threads', {
  user_thread: [
    {
      user_id: '123456',
      threads: ['789012']
    }
  ]
});

// Set filter để nhận tất cả threads của user_id "123456"
socket.emit('zalo:set-user-threads', {
  user_thread: [
    {
      user_id: '123456',
      threads: []  // Empty array = tất cả threads
    }
  ]
});

// Set filter cho nhiều users
socket.emit('zalo:set-user-threads', {
  user_thread: [
    {
      user_id: '123456',
      threads: ['789012', '789013']
    },
    {
      user_id: '654321',
      threads: ['111111']
    }
  ]
});
```

---

### 3. `zalo:send-message`
**Mô tả:** FE gửi tin nhắn qua Zalo.

**Khi nào nên gửi:**
- Khi user muốn gửi tin nhắn đến một user hoặc group Zalo

**Cấu trúc data:**
```typescript
{
  message: string | object,         // Nội dung tin nhắn (string hoặc object với msg, attachments, etc.)
  thread_id: string,                // Thread ID (user_id hoặc group_id) - REQUIRED
  user_id?: string,                  // Zalo user ID (optional, để tìm đúng instance)
  thread_type?: 'user' | 'group',   // Loại thread (optional, mặc định là 'user')
  client_data?: any                 // Client data để track message (optional)
}
```

**Validation:**
- `message`: required (string hoặc object)
- `thread_id`: required (string)
- `user_id`: optional (string)
- `thread_type`: optional ('user' | 'group')
- `client_data`: optional (any)

**Response (callback):**
```typescript
// Success
{
  success: true,
  data: {
    success: true,
    thread_id: string,
    thread_type: 'User' | 'Group',
    message: any,
    result: any,                    // Result từ Zalo API
    msg_id: string | null           // Message ID nếu có
  }
}

// Error
{
  success: false,
  message: string                   // Mô tả lỗi
}
```

**Ví dụ:**
```javascript
// Gửi tin nhắn text đến user
socket.emit('zalo:send-message', {
  message: 'Hello!',
  thread_id: '123456',
  thread_type: 'user',
  user_id: 'my_user_id',
  client_data: {
    temp_id: 'temp_123',
    timestamp: new Date().toISOString()
  }
}, (response) => {
  if (response.success) {
    console.log('Message sent:', response.data.msg_id);
  } else {
    console.error('Error:', response.message);
  }
});

// Gửi tin nhắn với attachments
socket.emit('zalo:send-message', {
  message: {
    msg: 'Check this out!',
    attachments: [
      {
        type: 'image',
        url: 'https://example.com/image.jpg'
      }
    ]
  },
  thread_id: '789012',
  thread_type: 'group',
  user_id: 'my_user_id'
}, (response) => {
  if (response.success) {
    console.log('Message with attachments sent');
  }
});
```

---

## Authentication

### Connection với JWT Token

Khi connect Socket.IO, FE cần gửi JWT token qua `handshake.auth.token`:

```javascript
const socket = io(SOCKET_URL, {
  auth: {
    token: 'your_jwt_token_here',
    user_thread: [  // Optional: có thể set user_thread ngay khi connect
      {
        user_id: '123456',
        threads: []
      }
    ]
  },
  transports: ['websocket', 'polling']
});
```

**Hoặc qua header Authorization:**
```javascript
const socket = io(SOCKET_URL, {
  extraHeaders: {
    Authorization: 'Bearer your_jwt_token_here'
  },
  transports: ['websocket', 'polling']
});
```

**Token phải chứa:**
- `odoo_user_id`: Odoo user ID để BE biết emit event đến đúng user

---

## User Thread Filter

### Cách hoạt động

User Thread Filter cho phép FE chỉ nhận các message phù hợp với filter đã set.

**Logic filter:**
1. Nếu socket không có `user_thread` filter → nhận tất cả messages
2. Nếu socket có `user_thread` filter:
   - Tìm entry có `user_id` khớp với `user_id` của message
   - Nếu không tìm thấy → không emit message
   - Nếu tìm thấy:
     - Nếu `threads` array rỗng `[]` → nhận tất cả threads của user đó
     - Nếu `threads` array có giá trị → chỉ nhận messages có `thread_id` trong array

**Ví dụ filter:**
```javascript
// Chỉ nhận message từ user "123456" và thread "789012"
user_thread: [
  {
    user_id: '123456',
    threads: ['789012']
  }
]

// Nhận tất cả messages từ user "123456"
user_thread: [
  {
    user_id: '123456',
    threads: []
  }
]

// Nhận messages từ nhiều users và threads
user_thread: [
  {
    user_id: '123456',
    threads: ['789012', '789013']
  },
  {
    user_id: '654321',
    threads: ['111111']
  }
]
```

**Lưu ý:**
- Filter chỉ áp dụng cho event `zalo:message`
- Event `zalo:user-revoked` được filter theo `user_id` (không cần `thread_id`)
- Có thể update filter bất cứ lúc nào bằng event `zalo:set-user-threads`

---

## Flow Diagram

### Flow gửi tin nhắn từ FE

```
FE                          BE                          Zalo API
│                           │                            │
│  zalo:send-message        │                            │
├──────────────────────────>│                            │
│                           │  sendMessage()             │
│                           ├───────────────────────────>│
│                           │                            │
│                           │  Message sent              │
│                           │<───────────────────────────┤
│                           │                            │
│  callback(success)        │                            │
│<──────────────────────────┤                            │
│                           │                            │
│                           │  handleMessage()           │
│                           │<───────────────────────────┤
│                           │                            │
│  zalo:message             │                            │
│<──────────────────────────┤                            │
```

### Flow nhận tin nhắn từ Zalo

```
Zalo API                    BE                          FE
│                           │                            │
│  New message              │                            │
├──────────────────────────>│                            │
│                           │                            │
│                           │  handleMessage()           │
│                           │  - Save to DB              │
│                           │  - Get sender info         │
│                           │  - Check user_thread filter│
│                           │                            │
│                           │  zalo:message              │
│                           ├───────────────────────────>│
```

---

## Best Practices

1. **Luôn check socket connection trước khi emit:**
   ```javascript
   if (socket && socket.connected) {
     socket.emit('zalo:send-message', data);
   }
   ```

2. **Handle disconnect và reconnect:**
   ```javascript
   socket.on('disconnect', () => {
     // Reconnect logic
   });
   ```

3. **Set user_thread filter khi user chọn threads:**
   ```javascript
   // Khi user chọn xem threads của một user
   socket.emit('zalo:set-user-threads', {
     user_thread: [{ user_id: selectedUserId, threads: selectedThreadIds }]
   });
   ```

4. **Clear filter khi user không chọn threads nào:**
   ```javascript
   // Có thể set empty array hoặc không set filter
   socket.emit('zalo:set-user-threads', {
     user_thread: []
   });
   ```

5. **Handle errors từ callback:**
   ```javascript
   socket.emit('zalo:send-message', data, (response) => {
     if (!response.success) {
       // Show error to user
       console.error('Error:', response.message);
     }
   });
   ```

---

## Error Handling

### Common Errors

1. **Authentication failed:**
   - Token không hợp lệ hoặc thiếu
   - Cần reconnect với token mới

2. **Invalid user_thread format:**
   - `user_thread` không phải array
   - Item trong array thiếu `user_id` hoặc `threads`
   - Response: `zalo:set-user-threads:error`

3. **Message send failed:**
   - `message` hoặc `thread_id` thiếu
   - Zalo API error
   - Response qua callback với `success: false`

---

## Changelog

- **2024-XX-XX**: Initial documentation
  - Added `zalo:message` event
  - Added `zalo:user-revoked` event
  - Added `zalo:set-user-threads` event
  - Added `zalo:send-message` event
  - Added user thread filter documentation

