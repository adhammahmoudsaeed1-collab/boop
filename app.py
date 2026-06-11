import socket
from flask import Flask, request, jsonify
from flask_cors import CORS
import google.generativeai as genai

app = Flask(__name__)
CORS(app)

# ==========================================
# إعداد مكتبة جوجل الرسمية لمنع خطأ 404 نهائياً
# ==========================================
# ⚠️ حط مفتاح الـ API بتاعك هنا
GEMINI_API_KEY = "AQ.Ab8RN6KrmmpJm_lPUKc3d9RvqnH-PieaZVJF7uM1_U6DbeENLQ"
genai.configure(api_key=GEMINI_API_KEY)

# استدعاء الموديل المستقر تلقائياً عبر المكتبة الرسمية
model = genai.GenerativeModel('gemini-1.5-flash')

@app.route('/ask', methods=['POST'])
def ask_gemini():
    try:
        data = request.get_json()
        if not data or "message" not in data:
            return jsonify({"error": "الرسالة فارغة يا هندسة!"}), 400
            
        user_text = data["message"].strip()
        
        # إرسال الطلب عبر المكتبة الرسمية
        response = model.generate_content(user_text)
        
        print("🔄 تم استقبال الطلب والرد من جوجل بنجاح! (حالة 200)")
        
        # تحويل الرد لهيكل يفهمه ملف app.js عندك بدون تعديل
        return jsonify({
            "candidates": [{
                "content": {
                    "parts": [{"text": response.text}]
                }
            }]
        })

    except Exception as e:
        print(f"❌ خطأ في السيرفر: {str(e)}")
        return jsonify({"error": f"حصلت مشكلة في السيرفر: {str(e)}"}), 500

def get_mobile_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"

if __name__ == '__main__':
    mobile_ip = get_mobile_ip()
    print("\n" + "="*50)
    print(f"  🚀 سيرفر المكتبة الرسمية جاهز الآن! 🚀")
    print(f"  📍 آي بي الموبايل: {mobile_ip}")
    print("="*50 + "\n")
    
    app.run(host='0.0.0.0', port=5000, debug=False)