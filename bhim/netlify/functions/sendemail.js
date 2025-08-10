// هذا هو محتوى ملف: /netlify/functions/sendEmail.js

exports.handler = async function(event) {
    // تأكد من أن الطلب هو من نوع POST
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const requestData = JSON.parse(event.body);
        
        // احصل على مفتاح API من متغيرات البيئة الآمنة
        const BREVO_API_KEY = process.env.BREVO_API_KEY;

        const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "accept": "application/json",
                "content-type": "application/json",
                "api-key": BREVO_API_KEY 
            },
            body: JSON.stringify({
                sender: { name: "جامعتك", email: "markolajinaso@gmail.com" },
                to: [{ email: requestData.email }],
                subject: "قبولك في برنامج الماجستير",
                htmlContent: `
                    <h2>تهانينا ${requestData.studentName}!</h2>
                    <p>يسرنا إعلامك بقبولك في برنامج الماجستير: <strong>${requestData.masterProgram}</strong>.</p>
                `
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message);
        }

        return {
            statusCode: 200,
            body: JSON.stringify({ message: "Email sent successfully!" })
        };

    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};