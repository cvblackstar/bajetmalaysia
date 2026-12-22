// Kadar duti setem dan yuran guaman: lihat property-fees.js.
// Pengecualian pembeli rumah pertama (Bajet 2027), bagi MOT dan perjanjian pinjaman:
// harga sehingga RM500,000: 100%.
// RM500,001 hingga RM750,000: 100% bagi RM500,000 pertama, 50% bagi baki, SPA 1 Jan 2027 hingga 31 Dis 2030.
const FIRST_HOME_CAP = 500000;
const FIRST_HOME_PARTIAL_CAP = 750000;
const { SST_RATE, motStampDuty, loanStampDuty, legalScaleFee } = window.BajetMY.propertyFees;

const money = value => window.BajetMY.formatCurrency(value);

function showError(message) {
    const el = document.getElementById("houseCostError");
    el.hidden = !message;
    el.textContent = message || "";
}

function setText(id, value) {
    document.getElementById(id).textContent = value;
}

function calculateHouseCost() {
    const price = Number(document.getElementById("propertyPrice").value);
    const margin = Number(document.getElementById("loanMargin").value);
    const firstHome = document.getElementById("firstHome").checked;
    const otherCosts = Math.max(0, Number(document.getElementById("otherCosts").value) || 0);

    if (!Number.isFinite(price) || price <= 0) {
        showError("Sila masukkan harga rumah yang lebih daripada RM0.");
        return;
    }
    if (!Number.isFinite(margin) || margin < 0 || margin > 100) {
        showError("Margin pinjaman mesti antara 0% dan 100%.");
        return;
    }
    showError("");

    const loan = price * margin / 100;
    const downPayment = price - loan;
    const exempt = firstHome && price <= FIRST_HOME_CAP;

    const partial = firstHome && price > FIRST_HOME_CAP && price <= FIRST_HOME_PARTIAL_CAP;

    const afterExemption = (duty, amount) => {
        if (exempt) return 0;
        if (partial) return (duty(amount) - duty(Math.min(amount, FIRST_HOME_CAP))) / 2;
        return duty(amount);
    };
    const motDuty = afterExemption(motStampDuty, price);
    const loanDuty = afterExemption(loanStampDuty, loan);
    const spaFee = legalScaleFee(price) * (1 + SST_RATE);
    const loanFee = legalScaleFee(loan) * (1 + SST_RATE);
    const fees = motDuty + loanDuty + spaFee + loanFee + otherCosts;
    const total = downPayment + fees;

    setText("totalCash", money(total));
    setText("resDownPayment", money(downPayment));
    setText("resLoan", money(loan));
    setText("resMotDuty", money(motDuty));
    setText("resLoanDuty", money(loanDuty));
    setText("resSpaFee", money(spaFee));
    setText("resLoanFee", money(loanFee));
    setText("resOther", money(otherCosts));
    setText("resFees", money(fees));
    setText("resFeesPct", `${(fees / price * 100).toFixed(1)}% daripada harga rumah`);

    const note = document.getElementById("exemptNote");
    const fullDuty = motStampDuty(price) + loanStampDuty(loan);
    if (exempt) {
        note.innerHTML = `<strong>Pengecualian pembeli rumah pertama digunakan.</strong><p>Anda jimat ${money(fullDuty)} duti setem. Syarat: warganegara yang tidak pernah memiliki rumah kediaman, harga sehingga RM500,000, dan SPA ditandatangani selewat-lewatnya 31 Disember 2030.</p>`;
    } else if (partial) {
        note.innerHTML = `<strong>Pengecualian sebahagian digunakan.</strong><p>Anda jimat ${money(fullDuty - motDuty - loanDuty)} duti setem: 100% bagi RM500,000 pertama dan 50% bagi baki. Hanya untuk SPA yang ditandatangani mulai 1 Januari 2027 hingga 31 Disember 2030. Jika tandatangan sebelum itu, duti penuh ${money(fullDuty)} dikenakan.</p>`;
    } else if (price <= FIRST_HOME_CAP) {
        note.innerHTML = `<strong>Pembeli rumah pertama?</strong><p>Rumah ini di bawah had RM500,000. Jika ini rumah pertama anda, tandakan kotak di sebelah dan anda boleh jimat ${money(fullDuty)} duti setem.</p>`;
    } else if (!firstHome && price <= FIRST_HOME_PARTIAL_CAP) {
        note.innerHTML = `<strong>Pembeli rumah pertama?</strong><p>Mulai 1 Januari 2027, rumah berharga RM500,001 hingga RM750,000 layak pengecualian sebahagian. Tandakan kotak rumah pertama untuk lihat anggarannya.</p>`;
    } else if (firstHome) {
        note.innerHTML = `<strong>Pengecualian tidak terpakai</strong><p>Pengecualian duti setem pembeli rumah pertama hanya untuk harga sehingga RM750,000. Rumah ini melebihi had, jadi duti setem penuh dikenakan.</p>`;
    } else {
        note.innerHTML = `<strong>Tiada pengecualian duti setem</strong><p>Pengecualian pembeli rumah pertama hanya untuk harga sehingga RM750,000.</p>`;
    }
}

document.getElementById("calculateHouseCostButton").addEventListener("click", calculateHouseCost);
document.querySelectorAll(".calculator-form-card input").forEach(el => {
    el.addEventListener("input", calculateHouseCost);
    el.addEventListener("change", calculateHouseCost);
});
calculateHouseCost();
