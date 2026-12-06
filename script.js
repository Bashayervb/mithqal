
// إعدادات مِثقال

let goldPrice24 = null;
let currentCalculation = null;

const taxRate = 0.15;

// النطاق المرجعي المبدئي

const referenceMin = 15;
const referenceMax = 20;
const highThreshold = 40;

const form = document.getElementById('goldForm');
const button = form.querySelector('button');

const targetSlider = document.getElementById('targetCost');
const formError = document.getElementById('formError');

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

    button.disabled = true;

    goldPrice24 = null;
    currentCalculation = null;

    document.getElementById('results').hidden = true;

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

        const updatedDate = new Date(data.updatedAt);

        const updated = Number.isNaN(updatedDate.getTime())

            ? 'وقت التحديث غير متاح'

            : updatedDate.toLocaleString('ar-SA', {
                calendar: 'gregory',
                timeZone: 'Asia/Riyadh'
            });

        document.getElementById('lastUpdate').textContent =
            'آخر تحديث: ' + updated +
            ' | المصدر: GoldAPI.dev';

        button.disabled = false;

    } catch (error) {

        goldPrice24 = null;

        [24, 22, 21, 18].forEach(function(karat) {

            document.getElementById('price' + karat)
                .textContent = '—';

        });

        document.getElementById('lastUpdate').textContent =
            'ما قدرنا نحدّث أسعار الذهب، جرّب تحدّث الصفحة.';

        console.error(error);

    }

}

// تقييم عرض البائع

function evaluateOffer(costPerGram) {

    let status;
    let message;
    let color;

    const cost = costPerGram.toFixed(2);

    if (costPerGram < referenceMin) {

        status = 'الزيادة على الجرام منخفضة';

        message =
            `بتدفع ${cost} ريال زيادة على كل جرام قبل الضريبة. ` +
            'هذي أقل من النطاق اللي نقارن عليه. ' +
            'تأكد من تفاصيل القطعة وقارنها بالعروض الثانية.';

        color = '#496B4D';

    } else if (costPerGram <= referenceMax) {

        status = 'التكلفة ضمن النطاق المرجعي';

        message =
            `بتدفع ${cost} ريال زيادة على كل جرام قبل الضريبة، ` +
            'وهذا ضمن النطاق اللي نقارن عليه، ' +
            'من 15 إلى 20 ريال للجرام.';

        color = '#496B4D';

    } else if (costPerGram <= highThreshold) {

        status = 'فيه مجال للتفاوض';

        message =
            `بتدفع ${cost} ريال زيادة على كل جرام قبل الضريبة. ` +
            'التكلفة أعلى من النطاق اللي نقارن عليه. ' +
            'جرّب تفاوض البائع، يمكن توفّر على نفسك مبلغ.';

        color = '#96702F';

    } else {

        status = 'الزيادة على الجرام مرتفعة';

        message =
            `بتدفع ${cost} ريال زيادة على كل جرام قبل الضريبة. ` +
            'إذا القطعة بسيطة، لا تستعجل بالشراء. ' +
            'جرّب تفاوض البائع أو شوف سعرها في محل ثاني.';

        color = '#AD503B';

    }

    const statusElement =
        document.getElementById('evaluationStatus');

    statusElement.textContent = status;
    statusElement.style.color = color;

    document.getElementById('evaluationMessage')
        .textContent = message;

    // تحريك مؤشر التقييم

    const markerPosition = Math.min(
        Math.max(costPerGram / 80 * 100, 0),
        100
    );

    document.getElementById('evaluationMarker')
        .style.right = markerPosition + '%';

}

// تحديث توزيع السعر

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

// حاسبة التفاوض

function updateNegotiation() {

    if (!currentCalculation) {
        return;
    }

    const targetCost = Number(targetSlider.value);

    const goldValue = currentCalculation.goldValue;
    const weight = currentCalculation.weight;
    const finalPrice = currentCalculation.finalPrice;

    const suggestedPrice =
        (goldValue + targetCost * weight) * (1 + taxRate);

    const difference = finalPrice - suggestedPrice;

    document.getElementById('targetCostLabel')
        .textContent = targetCost + ' ر.س';

    document.getElementById('suggestedPrice')
        .textContent = formatPrice(suggestedPrice);

    const savingElement =
        document.getElementById('potentialSaving');

    const savingLabel =
        document.getElementById('savingLabel');

    if (difference > 0.005) {

        savingLabel.textContent = 'كم ممكن توفّر؟';

        savingElement.textContent =
            formatPrice(difference);

        savingElement.style.color = '#496B4D';

    } else if (difference < -0.005) {

        savingLabel.textContent = 'كم بتدفع زيادة؟';

        savingElement.textContent =
            formatPrice(Math.abs(difference));

        savingElement.style.color = '#AD503B';

    } else {

        savingLabel.textContent = 'الفرق عن عرض البائع';

        savingElement.textContent = 'ما فيه فرق';

        savingElement.style.color = '#756B5D';

    }

}

// تحديث الحسبة عند تحريك المؤشر

targetSlider.addEventListener('input', updateNegotiation);

// إخفاء النتائج القديمة عند تغيير المدخلات

form.addEventListener('input', function() {

    document.getElementById('results').hidden = true;

    currentCalculation = null;

    clearError();

});

// تشغيل الحاسبة

form.addEventListener('submit', function(event) {

    event.preventDefault();

    clearError();

    if (goldPrice24 === null) {

        showError(
            'أسعار الذهب مو متاحة حاليًا، جرّب تحدّث الصفحة.'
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
        totalPrice <= 0
    ) {

        showError(
            'تأكد من الوزن والسعر اللي دخلته.'
        );

        return;

    }

    // حساب قيمة الذهب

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

    // حساب المصنعية وربح المحل

    const makingCost = priceBeforeTax - goldValue;

    if (makingCost < 0) {

        document.getElementById('results').hidden = true;

        currentCalculation = null;

        showError(
            'السعر اللي دخلته أقل من قيمة الذهب المرجعية قبل الضريبة. ' +
            'تأكد من العيار والوزن والسعر، وهل السعر شامل الضريبة أو لا.'
        );

        return;

    }

    // حساب التكلفة الإضافية لكل جرام

    const costPerGram = makingCost / weight;

    // حفظ الحسبة الحالية

    currentCalculation = {

        karat: karat,
        weight: weight,
        goldValue: goldValue,
        makingCost: makingCost,
        taxValue: taxValue,
        costPerGram: costPerGram,
        finalPrice: finalPrice

    };

    // عرض النتائج

    document.getElementById('pieceDetails').textContent =
        'عيار ' + karat + ' | وزن ' + weight + ' جرام';

    document.getElementById('goldValue').textContent =
        formatPrice(goldValue);

    document.getElementById('makingCost').textContent =
        formatPrice(makingCost);

    document.getElementById('taxValue').textContent =
        formatPrice(taxValue);

    document.getElementById('costPerGram').textContent =
        formatPrice(costPerGram);

    document.getElementById('finalPrice').textContent =
        formatPrice(finalPrice);

    // توزيع السعر

    updateBreakdown(
        goldValue,
        makingCost,
        taxValue,
        finalPrice
    );

    // تقييم العرض

    evaluateOffer(costPerGram);

    // إعداد حاسبة التفاوض

    const sliderMax = Math.max(
        100,
        Math.ceil(costPerGram / 10) * 10
    );

    targetSlider.max = sliderMax;

    document.getElementById('sliderMaxLabel')
        .textContent = sliderMax + ' ريال';

    targetSlider.value = Math.min(
        referenceMax,
        Math.floor(costPerGram)
    );

    updateNegotiation();

    // إظهار النتائج

    document.getElementById('results').hidden = false;

    document.getElementById('results').scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });

});

// تحديث الأسعار عند فتح الموقع

fetchGoldPrices();
// تحديث أسعار الذهب تلقائيًا كل 5 دقائق

setInterval(function () {

    // عدم إخفاء نتيجة الحسبة أثناء قراءتها
    if (currentCalculation === null) {
        fetchGoldPrices();
    }

}, 5 * 60 * 1000);