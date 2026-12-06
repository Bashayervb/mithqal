
// إعدادات مِثقال

let goldPrice24 = null;
let currentCalculation = null;
let isFetching = false;

const taxRate = 0.15;

const form = document.getElementById('goldForm');
const button = form.querySelector('button');
const formError = document.getElementById('formError');
const results = document.getElementById('results');

// حساب سعر الجرام حسب العيار

function getGoldPrice(karat) {

    return goldPrice24 * (karat / 24);

}

// تنسيق الأسعار

function formatPrice(price) {

    return price.toLocaleString('en-SA', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }) + ' ر.س';

}

// عرض رسالة الخطأ

function showError(message) {

    formError.textContent = message;
    formError.hidden = false;

}

// إخفاء رسالة الخطأ

function clearError() {

    formError.hidden = true;
    formError.textContent = '';

}

// جلب أسعار الذهب

async function fetchGoldPrices() {

    if (isFetching) {
        return;
    }

    isFetching = true;
    button.disabled = true;

    document.getElementById('lastUpdate').textContent =
        'لحظات، نحدّث لك أسعار الذهب...';

    try {

        const response = await fetch('/api/gold', {
            cache: 'no-store'
        });

        if (!response.ok) {

            throw new Error('تعذر جلب الأسعار');

        }

        const data = await response.json();

        // التحقق من صحة البيانات

        if (
            !Number.isFinite(Number(data.gram)) ||
            Number(data.gram) <= 0 ||
            data.currency !== 'SAR' ||
            Number(data.karat) !== 24
        ) {

            throw new Error('بيانات الأسعار غير صالحة');

        }

        goldPrice24 = Number(data.gram);

        const karats = [24, 22, 21, 18];

        karats.forEach(function(karat) {

            document.getElementById('price' + karat)
                .textContent = formatPrice(getGoldPrice(karat));

        });

        // عرض وقت تحديث الأسعار

        const updatedDate = new Date(data.updatedAt);

        const updated = Number.isNaN(updatedDate.getTime())

            ? 'غير متاح'

            : updatedDate.toLocaleString('ar-SA', {
                calendar: 'gregory',
                timeZone: 'Asia/Riyadh'
            });

        document.getElementById('lastUpdate').textContent =
            'آخر تحديث: ' + updated +
            ' | المصدر: GoldAPI.dev';

        button.disabled = false;

        // إخفاء الحسبة القديمة إذا تغيرت الأسعار

        if (
            currentCalculation &&
            currentCalculation.goldPrice24 !== goldPrice24
        ) {

            results.hidden = true;
            currentCalculation = null;

            showError(
                'تحدّث سعر الذهب، اضغط احسب لي عشان تشوف الحسبة الجديدة.'
            );

        }

    } catch (error) {

        goldPrice24 = null;
        currentCalculation = null;

        results.hidden = true;

        [24, 22, 21, 18].forEach(function(karat) {

            document.getElementById('price' + karat)
                .textContent = '—';

        });

        document.getElementById('lastUpdate').textContent =
            'ما قدرنا نحدّث أسعار الذهب، جرّب تحدّث الصفحة.';

        button.disabled = true;

        console.error(error);

    } finally {

        isFetching = false;

    }

}

// تحديث الرسم البياني

function updateBreakdown(
    goldValue,
    makingCost,
    taxValue,
    finalPrice
) {

    const goldPercentage =
        goldValue / finalPrice * 100;

    const makingPercentage =
        makingCost / finalPrice * 100;

    const taxPercentage =
        taxValue / finalPrice * 100;

    document.getElementById('goldBar')
        .style.width = goldPercentage + '%';

    document.getElementById('makingBar')
        .style.width = makingPercentage + '%';

    document.getElementById('taxBar')
        .style.width = taxPercentage + '%';

}

// إخفاء النتائج القديمة عند تغيير المدخلات

form.addEventListener('input', function() {

    results.hidden = true;

    currentCalculation = null;

    clearError();

});

// تشغيل الحاسبة

form.addEventListener('submit', function(event) {

    event.preventDefault();

    clearError();

    results.hidden = true;
    currentCalculation = null;

    if (goldPrice24 === null || isFetching) {

        showError(
            'أسعار الذهب مو متاحة حاليًا، جرّب بعد تحديث الأسعار.'
        );

        return;

    }

    const karat = Number(
        document.getElementById('karat').value
    );

    const weight = Number(
        document.getElementById('weight').value
    );

    const totalPrice = Number(
        document.getElementById('totalPrice').value
    );

    const taxIncluded =
        document.getElementById('taxIncluded').value;

    // التحقق من المدخلات

    if (
        ![18, 21, 22, 24].includes(karat) ||
        !Number.isFinite(weight) ||
        weight <= 0 ||
        !Number.isFinite(totalPrice) ||
        totalPrice <= 0 ||
        !['yes', 'no'].includes(taxIncluded)
    ) {

        showError(
            'تأكد من العيار والوزن والسعر اللي دخلته.'
        );

        return;

    }

    // حساب قيمة الذهب حسب سعر السوق

    const goldValue = getGoldPrice(karat) * weight;

    let priceBeforeTax;
    let taxValue;
    let finalPrice;

    // حساب الضريبة

    if (taxIncluded === 'yes') {

        priceBeforeTax = totalPrice / (1 + taxRate);

        taxValue = totalPrice - priceBeforeTax;

        finalPrice = totalPrice;

    } else {

        priceBeforeTax = totalPrice;

        taxValue = totalPrice * taxRate;

        finalPrice = totalPrice + taxValue;

    }

    // حساب المبلغ المتبقي بعد خصم الذهب والضريبة

    let makingCost = priceBeforeTax - goldValue;

    // التحقق من صحة النتائج

    if (
        !Number.isFinite(goldValue) ||
        !Number.isFinite(makingCost) ||
        !Number.isFinite(finalPrice)
    ) {

        showError('تأكد من الأرقام اللي دخلتها.');

        return;

    }

    // معالجة فروقات التقريب البسيطة

    if (makingCost < 0 && makingCost > -0.005) {

        makingCost = 0;

    }

    // معالجة السعر الأقل من القيمة المرجعية

    if (makingCost < 0) {

        showError(
            'حسب سعر الذهب اليوم، قيمة الذهب في القطعة ' +
            formatPrice(goldValue) +
            '، والسعر اللي دخلته بعد استبعاد الضريبة أقل منها. ' +
            'تأكد من الوزن والعيار وهل السعر شامل الضريبة أو لا.'
        );

        return;

    }

    // حساب المصنعية وربح المحل لكل جرام

    const costPerGram = makingCost / weight;

    // حفظ الحسبة الحالية

    currentCalculation = {

        goldPrice24: goldPrice24,
        karat: karat,
        weight: weight,
        goldValue: goldValue,
        makingCost: makingCost,
        taxValue: taxValue,
        costPerGram: costPerGram,
        finalPrice: finalPrice

    };

    // عرض تفاصيل القطعة

    document.getElementById('pieceDetails').textContent =
        'عيار ' + karat + ' | وزن ' + weight + ' جرام';

    // عرض قيمة الذهب

    document.getElementById('goldValue').textContent =
        formatPrice(goldValue);

    // عرض المصنعية وربح المحل

    document.getElementById('makingCost').textContent =
        formatPrice(makingCost);

    // عرض الضريبة

    document.getElementById('taxValue').textContent =
        formatPrice(taxValue);

    // عرض التكلفة الإضافية لكل جرام

    document.getElementById('costPerGram').textContent =
        formatPrice(costPerGram);

    // عرض السعر النهائي

    document.getElementById('finalPrice').textContent =
        formatPrice(finalPrice);

    // تحديث توزيع السعر

    updateBreakdown(
        goldValue,
        makingCost,
        taxValue,
        finalPrice
    );

    // إظهار النتائج

    results.hidden = false;

    results.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });

});

// جلب الأسعار عند فتح الموقع

fetchGoldPrices();

// تحديث الأسعار تلقائيًا كل خمس دقائق

setInterval(fetchGoldPrices, 5 * 60 * 1000);
