
require('dotenv').config();

const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// التخزين المؤقت للأسعار
let cachedGoldData = null;
let lastFetchTime = 0;
let pendingRequest = null;

// مدة التخزين: 5 دقائق
const CACHE_DURATION = 5 * 60 * 1000;

// جلب الأسعار من المصدر
async function fetchGoldData() {

    const response = await fetch(
        'https://goldapi.dev/api/v1/price/XAU/SAR',
        {
            headers: {
                'X-API-Key': process.env.GOLD_API_KEY
            }
        }
    );

    if (!response.ok) {
        throw new Error('تعذر جلب أسعار الذهب');
    }

    const data = await response.json();

    // التحقق من صحة البيانات
    if (
        !Number.isFinite(Number(data.gram)) ||
        Number(data.gram) <= 0 ||
        data.currency !== 'SAR' ||
        Number(data.karat) !== 24
    ) {
        throw new Error('بيانات الذهب غير صالحة');
    }

    // حفظ الأسعار
    cachedGoldData = data;
    lastFetchTime = Date.now();

    console.log('تم تحديث أسعار الذهب');

    return data;
}

// API الخاص بموقع مِثقال
app.get('/api/gold', async (req, res) => {

    res.set('Cache-Control', 'no-store');

    try {

        const now = Date.now();

        // استخدام الأسعار المحفوظة إذا لم تمر 5 دقائق
        if (
            cachedGoldData &&
            now - lastFetchTime < CACHE_DURATION
        ) {

            console.log('تم استخدام الأسعار المحفوظة');

            return res.json(cachedGoldData);
        }

        // منع تكرار الطلبات المتزامنة
        if (!pendingRequest) {

            pendingRequest = fetchGoldData()
                .finally(() => {
                    pendingRequest = null;
                });

        }

        const data = await pendingRequest;

        res.json(data);

    } catch (error) {

        console.error(error.message);

        res.status(503).json({
            error: 'تعذر تحديث أسعار الذهب'
        });

    }

});

// تشغيل الصفحة الرئيسية
app.get('/', (req, res) => {

    res.sendFile(path.join(__dirname, 'index.html'));

});

// تشغيل ملف التصميم
app.get('/style.css', (req, res) => {

    res.sendFile(path.join(__dirname, 'style.css'));

});

// تشغيل JavaScript
app.get('/script.js', (req, res) => {

    res.sendFile(path.join(__dirname, 'script.js'));

});

// تشغيل الخطوط
app.use('/fonts', express.static(
    path.join(__dirname, 'fonts')
));

// تشغيل السيرفر
app.listen(PORT, () => {

    console.log(`Mithqal: http://localhost:${PORT}`);

});
