import { getbeneficiaries, finduserbyaccount, findbeneficiarieByid, rechargerWallet } from "../Model/database.js";

const user = JSON.parse(sessionStorage.getItem("currentUser"));

// DOM elements
const greetingName = document.getElementById("greetingName");
const currentDate = document.getElementById("currentDate");
const solde = document.getElementById("availableBalance");
const incomeElement = document.getElementById("monthlyIncome");
const expensesElement = document.getElementById("monthlyExpenses");
const activecards = document.getElementById("activeCards");
const transactionsList = document.getElementById("recentTransactionsList");
const transferBtn = document.getElementById("quickTransfer");
const transferSection = document.getElementById("transferPopup");
const closeTransferBtn = document.getElementById("closeTransferBtn");
const cancelTransferBtn = document.getElementById("cancelTransferBtn");
const beneficiarySelect = document.getElementById("beneficiary");
const sourceCard = document.getElementById("sourceCard");
const submitTransferBtn = document.getElementById("submitTransferBtn");
const topupBtn = document.getElementById("quickTopup");
const topupSection = document.getElementById("topupPopup");
const closeTopupBtn = document.getElementById("closeTopupBtn");
const cancelTopupBtn = document.getElementById("cancelTopupBtn");
const submitTopupBtn = document.getElementById("submitTopupBtn");

// Guard
if (!user) {
  alert("User not authenticated");
  window.location.href = "/index.html";
}

// Events
transferBtn.addEventListener("click", handleTransfersection);
closeTransferBtn.addEventListener("click", closeTransfer);
cancelTransferBtn.addEventListener("click", closeTransfer);
submitTransferBtn.addEventListener("click", handleTransfer);
topupBtn.addEventListener("click", openTopup);
closeTopupBtn.addEventListener("click", closeTopup);
cancelTopupBtn.addEventListener("click", closeTopup);
submitTopupBtn.addEventListener("click", handleTopup);

// ── Dashboard ─────────────────────────────────────────────────────────────

const getDashboardData = () => {
  const monthlyIncome = user.wallet.transactions
    .filter((t) => t.type === "credit")
    .reduce((total, t) => total + t.amount, 0);

  const monthlyExpenses = user.wallet.transactions
    .filter((t) => t.type === "debit")
    .reduce((total, t) => total + t.amount, 0);

  return {
    userName: user.name,
    currentDate: new Date().toLocaleDateString("fr-FR"),
    availableBalance: `${user.wallet.balance} ${user.wallet.currency}`,
    activeCards: user.wallet.cards.length,
    monthlyIncome: `${monthlyIncome} MAD`,
    monthlyExpenses: `${monthlyExpenses} MAD`,
  };
};

function renderDashboard() {
  const dashboardData = getDashboardData();
  if (dashboardData) {
    greetingName.textContent = dashboardData.userName;
    currentDate.textContent = dashboardData.currentDate;
    solde.textContent = dashboardData.availableBalance;
    incomeElement.textContent = dashboardData.monthlyIncome;
    expensesElement.textContent = dashboardData.monthlyExpenses;
    activecards.textContent = dashboardData.activeCards;
  }

  transactionsList.innerHTML = "";
  user.wallet.transactions.forEach((transaction) => {
    const transactionItem = document.createElement("div");
    transactionItem.className = "transaction-item";
    transactionItem.innerHTML = `
      <div>${transaction.date}</div>
      <div>${transaction.amount} MAD</div>
      <div>${transaction.type}</div>
    `;
    transactionsList.appendChild(transactionItem);
  });
}

renderDashboard();

// ── Transfer popup ────────────────────────────────────────────────────────

function closeTransfer() {
  transferSection.classList.remove("active");
  document.body.classList.remove("popup-open");
}

function handleTransfersection() {
  transferSection.classList.add("active");
  document.body.classList.add("popup-open");
}

// ── Beneficiaries & Cards ─────────────────────────────────────────────────

const beneficiaries = getbeneficiaries(user.id);

function renderBeneficiaries() {
  beneficiaries.forEach((beneficiary) => {
    const option = document.createElement("option");
    option.value = beneficiary.id;
    option.textContent = beneficiary.name;
    beneficiarySelect.appendChild(option);
  });
}

renderBeneficiaries();

function renderCards() {
  user.wallet.cards.forEach((card) => {
    const option = document.createElement("option");
    option.value = card.numcards;
    option.textContent = card.type + "****" + card.numcards;
    sourceCard.appendChild(option);
  });
}

renderCards();

function renderTopupCards() {
  const topupCard = document.getElementById("topupCard");
  user.wallet.cards.forEach((card) => {
    const option = document.createElement("option");
    option.value = card.numcards;
    option.textContent = card.type + "****" + card.numcards;
    topupCard.appendChild(option);
  });
}

renderTopupCards();

// ── Topup popup ───────────────────────────────────────────────────────────

function openTopup() {
  topupSection.classList.add("active");
  document.body.classList.add("popup-open");
}

function closeTopup() {
  topupSection.classList.remove("active");
  document.body.classList.remove("popup-open");
}

function handleTopup(e) {
  e.preventDefault();
  const amount = Number(document.getElementById("topupAmount").value);
  const selectedCard = document.getElementById("topupCard").value;

  if (!selectedCard) {
    alert("Veuillez sélectionner une carte");
    return;
  }
  if (!amount || amount <= 0) {
    alert("Veuillez entrer un montant valide");
    return;
  }

  rechargerWallet(user.id, amount);
  user.wallet.balance += amount;
  user.wallet.transactions.push({
    id: Date.now().toString(),
    type: "credit",
    amount: amount,
    date: new Date().toLocaleDateString(),
    from: "Recharge",
    to: user.account,
  });

  sessionStorage.setItem("currentUser", JSON.stringify(user));
  renderDashboard();
  closeTopup();
  alert(`Recharge de ${amount} MAD effectuée avec succès !`);
}

// ── Transfer ──────────────────────────────────────────────────────────────

function checkUser(numcompte) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const beneficiary = finduserbyaccount(numcompte);
      if (beneficiary) {
        resolve(beneficiary);
      } else {
        reject(new Error("Bénéficiaire introuvable"));
      }
    }, 2000);
  });
}

function checkSolde(expediteur, amount) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (expediteur.wallet.balance > amount) {
        resolve("Solde suffisant");
      } else {
        reject(new Error("Solde insuffisant"));
      }
    }, 3000);
  });
}

function updateSolde(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      expediteur.wallet.balance -= amount;
      destinataire.wallet.balance += amount;
      resolve("Mise à jour du solde effectuée");
    }, 200);
  });
}

function addtransactions(expediteur, destinataire, amount) {
  return new Promise((resolve) => {
    setTimeout(() => {
      const debit = {
        id: Date.now(),
        type: "debit",
        amount: amount,
        date: new Date().toLocaleDateString(),
        to: destinataire.name,
      };
      const credit = {
        id: Date.now() + 1,
        type: "credit",
        amount: amount,
        date: new Date().toLocaleDateString(),
        from: expediteur.name,
      };
      expediteur.wallet.transactions.push(debit);
      destinataire.wallet.transactions.push(credit);
      resolve("Transaction enregistrée avec succès");
    }, 3000);
  });
}

// ✅ VERSION ASYNC/AWAIT
async function transfer(expediteur, numcompte, amount) {
  try {
    const destinataire = await checkUser(numcompte);
    console.log("Étape 1 : destinataire trouvé →", destinataire.name);

    const soldeMessage = await checkSolde(expediteur, amount);
    console.log("Étape 2 :", soldeMessage);

    const updateMessage = await updateSolde(expediteur, destinataire, amount);
    console.log("Étape 3 :", updateMessage);

    const transactionMessage = await addtransactions(expediteur, destinataire, amount);
    console.log("Étape 4 :", transactionMessage);

    console.log(`Transfert de ${amount} MAD réussi !`);

    sessionStorage.setItem("currentUser", JSON.stringify(user));
    renderDashboard();
    closeTransfer();

  } catch (err) {
    console.error("Erreur lors du transfert :", err.message);
    alert(err.message);
  }
}

// ✅ handleTransfer async aussi
async function handleTransfer(e) {
  e.preventDefault();

  const beneficiaryId = document.getElementById("beneficiary").value;
  const beneficiaryAccount = findbeneficiarieByid(user.id, beneficiaryId).account;
  const amount = Number(document.getElementById("amount").value);

  await transfer(user, beneficiaryAccount, amount);
}