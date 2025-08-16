// --- Collect debt inputs ---
function getDebts() {
    const rows = document.querySelectorAll('.debtRow');
    const debts = [];
    rows.forEach(row => {
        const bal = parseFloat(row.querySelector('.balance').value);
        const apr = parseFloat(row.querySelector('.apr').value)/100;
        const minp = parseFloat(row.querySelector('.minp').value);
        if (!isNaN(bal) && !isNaN(apr) && !isNaN(minp)) {
            debts.push([bal, apr, minp]);
        }
    });
    return debts;
}

// --- Collect extra budget ---
function getExtraBudget() {
    return parseFloat(document.getElementById('extraBudgetInput').value) || 0;
}

// --- Update debts UI ---
document.getElementById('addDebtBtn').addEventListener('click', () => {
    const container = document.getElementById('debtsContainer');
    const div = document.createElement('div');
    div.className = 'debtRow';
    div.innerHTML = `
        Balance: <input type="number" class="balance" value="0">
        APR (%): <input type="number" class="apr" value="0">
        Min Payment: <input type="number" class="minp" value="0">
        <button class="removeDebt">Remove</button>
    `;
    container.appendChild(div);

    div.querySelector('.removeDebt').addEventListener('click', () => div.remove());
});

// --- Run Simulation ---
function runAvalancheSimulation() {
    const debts = getDebts();
    const extraBudget = getExtraBudget();
    const months = 60;

    const balances = debts.map(d => d[0]);
    const aprs = debts.map(d => d[1]);
    const minPay = debts.map(d => d[2]);

    const netWorthData = [];
    const debtOverTime = Array(debts.length).fill(0).map(() => []);

    for (let t = 0; t < months; t++) {
        let remaining = extraBudget;

        // Pay minimums
        for (let i = 0; i < debts.length; i++) {
            balances[i] -= minPay[i];
            remaining -= minPay[i];
        }

        // Avalanche extra payments
        let indices = aprs.map((v,i)=>i).sort((a,b)=>aprs[b]-aprs[a]);
        for (let i of indices) {
            if (balances[i] <= 0) continue;
            let pay = Math.min(balances[i], remaining);
            balances[i] -= pay;
            remaining -= pay;
            if (remaining <= 0) break;
        }

        // Apply monthly interest
        for (let i = 0; i < debts.length; i++) {
            if (balances[i] > 0) balances[i] *= (1 + aprs[i]/12);
            debtOverTime[i].push(balances[i]);
        }

        // Net worth = remaining - total debt
        const net = remaining - balances.reduce((a,b)=>a+b, 0);
        netWorthData.push(net);
    }

    return { netWorthData, debtOverTime, debts };
}

// --- Update charts ---
function updateCharts() {
    const { netWorthData, debtOverTime, debts } = runAvalancheSimulation();

    // Net worth line
    netWorthChart.data.labels = Array.from({length: netWorthData.length}, (_,i)=>i+1);
    netWorthChart.data.datasets[0].data = netWorthData;
    netWorthChart.update();

    // Debt bar (final balances)
    debtChart.data.labels = debts.map((_,i)=>'Debt ' + (i+1));
    debtChart.data.datasets[0].data = debtOverTime.map(d=>d[d.length-1]);
    debtChart.update();
}

// --- Initialize ---
initCharts();
document.getElementById('runBtn').addEventListener('click', updateCharts);