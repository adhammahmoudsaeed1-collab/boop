// ==========================================
// 1. إعدادات الـ API والربط بالسيرفر الخاص بك (الموبايل في الشبكة)
// ==========================================
const SERVER_URL = "http://192.168.100.3:5000/ask"; 

const MAX_ATTEMPTS = 5; 
let userAttempts = 0;
let selectedFile = null; // متغير لحفظ الملف أو الصورة المحددة لإرسالها

// ==========================================
// 2. جلب جميع عناصر الواجهة (DOM Elements)
// ==========================================
const userInput = document.getElementById('user-input');
const messagesWrapper = document.getElementById('messages-wrapper');
const sendBtn = document.getElementById('send-btn');
const initialState = document.getElementById('initial-state');

const sidebar = document.getElementById('sidebar');
const toggleSidebarBtn = document.getElementById('toggle-sidebar');

const plusBtn = document.getElementById('plus-btn');
const plusMenu = document.getElementById('plus-menu');
const hiddenFileInput = document.getElementById('hidden-file-input');
const hiddenCamInput = document.getElementById('hidden-cam-input'); 

const uploadFileTrigger = document.getElementById('upload-file-trigger');
const uploadImgTrigger = document.getElementById('upload-img-trigger');
const camTrigger = document.getElementById('cam-trigger');

const micBtn = document.getElementById('mic-btn');

let recognition;
let isListening = false;

// ==========================================
// 3. دالة الإرسال الذكية (تدعم النصوص + الملفات والصور)
// ==========================================
async function sendMessage() {
    if (!userInput || !messagesWrapper) return;
    
    const text = userInput.value.trim();
    // التحقق من وجود نص أو ملف مرفوع على الأقل للإرسال
    if (!text && !selectedFile) return;

    if (initialState) {
        initialState.style.display = 'none';
    }

    // عرض رسالة المستخدم (مع اسم الملف لو موجود)
    let displayHtml = text;
    if (selectedFile) {
        displayHtml += `<br><span style="font-size:12px; color:#8b5cf6;"><i class="fa-solid fa-paperclip"></i> مرفق: ${selectedFile.name}</span>`;
    }
    appendMessage(displayHtml, 'user');
    
    // تصفير الخانات فوراً تجنباً للتكرار
    userInput.value = "";

    if (userAttempts >= MAX_ATTEMPTS) {
        showErrorLimitMessage();
        return;
    }

    userAttempts++;

    // إنشاء أنميشن نقاط الانتظار (...)
    const typingDiv = document.createElement('div');
    typingDiv.className = 'msg ai-msg';
    typingDiv.innerHTML = `<div class="msg-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
    messagesWrapper.appendChild(typingDiv);
    scrollToBottom();

    // تجهيز البيانات للإرسال (باستخدام FormData لدعم رفع الملفات والصور للسيرفر)
    const formData = new FormData();
    formData.append("message", text);
    if (selectedFile) {
        formData.append("file", selectedFile); // يرسل ملف الصورة أو الكاميرا تحت اسم 'file'
    }

    try {
        // إرسال الـ FormData إلى خادم البايثون (تيرمكس)
        const response = await fetch(SERVER_URL, {
            method: "POST",
            body: formData // يتم إرسال الـ body كـ FormData مباشرة بدلاً من JSON لدعم المرفقات
        });

        const data = await response.json();
        
        // إزالة أنميشن نقاط الانتظار بمجرد وصول الرد
        if (messagesWrapper.contains(typingDiv)) messagesWrapper.removeChild(typingDiv);

        // إعادة تصفير الملف المحدد بعد الإرسال الناجح
        selectedFile = null;

        if (data.candidates && data.candidates[0].content && data.candidates[0].content.parts[0]) {
            const aiText = data.candidates[0].content.parts[0].text;
            appendMessage(aiText, 'ai');
        } else {
            if (data.error) {
                let errorText = typeof data.error === 'object' ? (data.error.message || JSON.stringify(data.error)) : data.error;
                appendMessage(`❌ تنبيه من السيرفر: ${errorText}`, 'ai');
            } else if (data.error_details) {
                appendMessage(`❌ تفاصيل الخطأ: ${JSON.stringify(data.error_details)}`, 'ai');
            } else {
                throw new Error();
            }
        }

    } catch (e) {
        if (messagesWrapper.contains(typingDiv)) messagesWrapper.removeChild(typingDiv);
        if (userAttempts > 0) userAttempts--; 
        selectedFile = null;
        
        showErrorLimitMessage();
        console.error("تفاصيل الخطأ في الاتصال بالسيرفر: ", e);
    }
}

// ==========================================
// 4. تفعيل وتشغيل كافة أزرار الواجهة والمرفقات
// ==========================================
if (sendBtn) sendBtn.addEventListener('click', sendMessage);
if (userInput) {
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
}

if (plusBtn && plusMenu) {
    plusBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        plusMenu.classList.toggle('hidden');
    });
    document.addEventListener('click', () => plusMenu.classList.add('hidden'));
}

// تشغيل خيار رفع الملفات العادية
if (uploadFileTrigger && hiddenFileInput) {
    uploadFileTrigger.addEventListener('click', () => {
        hiddenFileInput.removeAttribute('capture');
        hiddenFileInput.accept = "*/*";
        hiddenFileInput.click();
    });
}

// تشغيل خيار رفع الصور من الاستوديو
if (uploadImgTrigger && hiddenFileInput) {
    uploadImgTrigger.addEventListener('click', () => {
        hiddenFileInput.removeAttribute('capture');
        hiddenFileInput.accept = "image/*";
        hiddenFileInput.click();
    });
}

// مستمع الأحداث لملفات الاستوديو/الملفات العادية
if (hiddenFileInput) {
    hiddenFileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            selectedFile = file;
            alert(`📁 تم تجهيز الملف: (${file.name}) - اكتب رسالتك واضغط إرسال.`);
        }
    });
}

// [تفعيل الكاميرا الفوري الحقيقي]
if (camTrigger && hiddenCamInput) {
    camTrigger.addEventListener('click', () => {
        hiddenCamInput.click(); // فتح الكاميرا فوراً وبشكل مباشر
    });

    hiddenCamInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            selectedFile = file; // حفظ الصورة الملتقطة لإرسالها مع الضغطة القادمة
            alert(`📸 تم التقاط الصورة بنجاح وجاهزة للإرسال!`);
        }
    });
}

if (toggleSidebarBtn && sidebar) {
    toggleSidebarBtn.addEventListener('click', () => {
        sidebar.classList.toggle('active');
    });
}

// ==========================================
// 5. نظام الميكروفون وتحويل الصوت إلى نص
// ==========================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false; 
    recognition.lang = 'ar-EG';    
    recognition.interimResults = false;

    recognition.onstart = () => {
        isListening = true;
        if (micBtn) {
            micBtn.style.color = '#ef4444'; 
            micBtn.style.transform = 'scale(1.15)';
        }
        if (userInput) userInput.placeholder = "جاري الاستماع إليك الآن، تحدث...";
    };

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (userInput) {
            userInput.value = transcript; 
        }
    };

    recognition.onend = () => {
        isListening = false;
        if (micBtn) {
            micBtn.style.color = ''; 
            micBtn.style.transform = '';
        }
        if (userInput) userInput.placeholder = "اسأل Boop عن أي شئ   ...";
    };

    recognition.onerror = (event) => {
        console.error("خطأ في تقنية الصوت: ", event.error);
        isListening = false;
    };

    if (micBtn) {
        micBtn.addEventListener('click', () => {
            if (isListening) {
                recognition.stop();
            } else {
                recognition.start();
            }
        });
    }
} else {
    if (micBtn) {
        micBtn.addEventListener('click', () => {
            alert("❌ متصفحك الحالي لا يدعم ميزة تحويل الصوت إلى نص مباشرة.");
        });
    }
}

// ==========================================
// 6. الدوال المساعدة للواجهة (UI Helpers)
// ==========================================
function showErrorLimitMessage() {
    setTimeout(() => {
        const errMessage = `❌ لقد حدثت مشكلة، برجاء المحاولة مرة أخرى في وقت لاحق.`;
        appendMessage(errMessage, 'ai');
    }, 300);
}

function appendMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `msg ${sender}-msg`;
    msgDiv.innerHTML = `<div class="msg-bubble">${text}</div>`;
    messagesWrapper.appendChild(msgDiv);
    scrollToBottom();
}

function scrollToBottom() {
    const chatContainer = document.getElementById('chat-container');
    if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
}