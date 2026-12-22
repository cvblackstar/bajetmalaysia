// Medan kadar bernama annualRate (dahulu interestRate) supaya kadar flat lama yang tersimpan dalam pelayar tidak dibaca sebagai EIR.
document.addEventListener('DOMContentLoaded', () => {
    const calculateBtn = document.getElementById('calculateBtn');
    calculateBtn.addEventListener('click', calculateCarLoan);

    const inputs = document.querySelectorAll('#carForm input, #carForm select');
    inputs.forEach(input => {
        input.addEventListener('input', calculateCarLoan);
        input.addEventListener('change', calculateCarLoan);
    });

    calculateCarLoan();
});

function calculateCarLoan() {
    const carPrice = parseFloat(document.getElementById('carPrice').value) || 0;
    const downPayment = parseFloat(document.getElementById('downPayment').value) || 0;
    const annualInterestRate = parseFloat(document.getElementById('annualRate').value) || 0;
    const loanDurationYears = parseInt(document.getElementById('loanDuration').value) || 0;

    // 1. Kira jumlah pinjaman bersih
    const loanAmount = Math.max(0, carPrice - downPayment);

    const totalMonths = loanDurationYears * 12;
    const flat = document.getElementById('rateMethod').value === 'flat';
    let monthlyPayment = 0;

    // 2. Bayaran bulanan
    if (totalMonths > 0) {
        if (flat) {
            // Kadar flat: faedah atas pinjaman asal sepanjang tempoh
            monthlyPayment = loanAmount * (1 + (annualInterestRate / 100) * loanDurationYears) / totalMonths;
        } else {
            // Baki berkurangan (Akta Sewa Beli (Pindaan) 2026)
            const r = annualInterestRate / 100 / 12;
            monthlyPayment = r > 0 ? loanAmount * r / (1 - Math.pow(1 + r, -totalMonths)) : loanAmount / totalMonths;
        }
    }

    // 3. Jumlah keseluruhan perlu dibayar
    const totalPayment = monthlyPayment * totalMonths;
    const totalInterest = Math.max(0, totalPayment - loanAmount);
    const eir = flat ? effectiveRate(loanAmount, monthlyPayment, totalMonths) : annualInterestRate;

    // Paparkan hasil pada senarai ringkasan baharu
    document.getElementById('monthlyPayment').textContent = formatRM(monthlyPayment);
    document.getElementById('resCarPrice').textContent = formatRM(carPrice);
    document.getElementById('resDownPayment').textContent = formatRM(downPayment);
    document.getElementById('resTotalLoan').textContent = formatRM(loanAmount);
    document.getElementById('resEir').textContent = `${eir.toFixed(2)}%`;
    document.getElementById('rateHint').textContent = flat
        ? 'Kadar flat nampak rendah. Bandingkan guna kadar efektif dalam ringkasan.'
        : 'Masukkan kadar efektif (EIR) yang bank bagi.';
    document.getElementById('resTotalInterest').textContent = formatRM(totalInterest);
    document.getElementById('resTotalPayment').textContent = formatRM(totalPayment);
}

// Cari kadar tahunan atas baki berkurangan yang memberi ansuran yang sama
function effectiveRate(principal, payment, months) {
    if (principal <= 0 || months <= 0 || payment * months <= principal) return 0;
    let low = 0, high = 0.1;
    for (let i = 0; i < 80; i++) {
        const mid = (low + high) / 2;
        const value = payment * (1 - Math.pow(1 + mid, -months)) / mid;
        if (value > principal) low = mid; else high = mid;
    }
    return low * 12 * 100;
}

function formatRM(amount) {
    return window.BajetMY.formatCurrency(amount);
}
