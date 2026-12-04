
"use client";

import { useMemo, useState } from "react";

type Member = {
  id: string;
  name: string;
};

type BillItem = {
  id: string;
  name: string;
  price: number;
  memberIds: string[];
};

type Payment = {
  id: string;
  description: string;
  amount: number;
  paidBy: string;
};

type Transfer = {
  from: string;
  to: string;
  amount: number;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function allocateAmount(
  amount: number,
  members: Member[],
  subtotals: Record<string, number>
) {
  const total = Object.values(subtotals).reduce(
    (sum, value) => sum + value,
    0
  );

  const result: Record<string, number> = {};

  members.forEach((member) => {
    result[member.id] = 0;
  });

  if (total <= 0 || amount <= 0) return result;

  const allocations = members.map((member) => {
    const exact = (amount * (subtotals[member.id] || 0)) / total;

    return {
      id: member.id,
      value: Math.floor(exact),
      remainder: exact - Math.floor(exact),
    };
  });

  let remaining =
    amount -
    allocations.reduce((sum, item) => sum + item.value, 0);

  [...allocations]
    .sort((a, b) => b.remainder - a.remainder)
    .forEach((item) => {
      if (remaining > 0) {
        const target = allocations.find(
          (allocation) => allocation.id === item.id
        );

        if (target) target.value++;
        remaining--;
      }
    });

  allocations.forEach((item) => {
    result[item.id] = item.value;
  });

  return result;
}

function calculateTransfers(
  members: Member[],
  balances: Record<string, number>
): Transfer[] {
  const debtors = members
    .map((member) => ({
      id: member.id,
      amount: Math.max(0, -(balances[member.id] || 0)),
    }))
    .filter((member) => member.amount > 0);

  const creditors = members
    .map((member) => ({
      id: member.id,
      amount: Math.max(0, balances[member.id] || 0),
    }))
    .filter((member) => member.amount > 0);

  const transfers: Transfer[] = [];

  let debtorIndex = 0;
  let creditorIndex = 0;

  while (
    debtorIndex < debtors.length &&
    creditorIndex < creditors.length
  ) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];

    const amount = Math.min(debtor.amount, creditor.amount);

    if (amount > 0) {
      transfers.push({
        from: debtor.id,
        to: creditor.id,
        amount,
      });
    }

    debtor.amount -= amount;
    creditor.amount -= amount;

    if (debtor.amount === 0) debtorIndex++;
    if (creditor.amount === 0) creditorIndex++;
  }

  return transfers;
}

function SectionHeading({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-sm font-bold text-violet-700">
        {number}
      </div>
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
    </div>
  );
}

export default function CreatePage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [items, setItems] = useState<BillItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [newMember, setNewMember] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const [newPaymentDescription, setNewPaymentDescription] = useState("");
  const [newPaymentAmount, setNewPaymentAmount] = useState("");
  const [newPaymentPayer, setNewPaymentPayer] = useState("");

  const [tax, setTax] = useState("0");
  const [service, setService] = useState("0");
  const [billName, setBillName] = useState("");

  const cardClass =
    "rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7";

  // HITUNG SUBTOTAL SETIAP ANGGOTA
  const memberSubtotals = useMemo(() => {
    const result: Record<string, number> = {};

    members.forEach((member) => {
      result[member.id] = 0;
    });

    items.forEach((item) => {
      const assigned = item.memberIds.filter((id) =>
        members.some((member) => member.id === id)
      );

      if (!assigned.length) return;

      const base = Math.floor(item.price / assigned.length);
      const remainder = item.price - base * assigned.length;

      assigned.forEach((id, index) => {
        result[id] += base + (index < remainder ? 1 : 0);
      });
    });

    return result;
  }, [items, members]);

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);

  const taxAmount = Math.max(0, Number(tax) || 0);
  const serviceAmount = Math.max(0, Number(service) || 0);
  const grandTotal = subtotal + taxAmount + serviceAmount;

  // ALOKASI TAX DAN SERVICE
  const taxAllocation = allocateAmount(
    taxAmount,
    members,
    memberSubtotals
  );

  const serviceAllocation = allocateAmount(
    serviceAmount,
    members,
    memberSubtotals
  );

  const memberTotals = members.map((member) => ({
    ...member,
    subtotal: memberSubtotals[member.id] || 0,
    tax: taxAllocation[member.id] || 0,
    service: serviceAllocation[member.id] || 0,
    total:
      (memberSubtotals[member.id] || 0) +
      (taxAllocation[member.id] || 0) +
      (serviceAllocation[member.id] || 0),
  }));

  // TOTAL PEMBAYARAN SETIAP ANGGOTA
  const memberPayments = members.map((member) => ({
    ...member,
    paid: payments
      .filter((payment) => payment.paidBy === member.id)
      .reduce((sum, payment) => sum + payment.amount, 0),
  }));

  const totalPaid = payments.reduce(
    (sum, payment) => sum + payment.amount,
    0
  );

  // SALDO POSITIF = MENERIMA UANG
  // SALDO NEGATIF = HARUS MEMBAYAR
  const balances: Record<string, number> = {};

  members.forEach((member) => {
    const totalOwed =
      memberTotals.find((item) => item.id === member.id)?.total || 0;

    const paid =
      memberPayments.find((item) => item.id === member.id)?.paid || 0;

    balances[member.id] = paid - totalOwed;
  });

  const transfers = calculateTransfers(members, balances);

  const totalToReceive = members.reduce(
    (sum, member) => sum + Math.max(0, balances[member.id] || 0),
    0
  );

  const totalToPay = members.reduce(
    (sum, member) => sum + Math.max(0, -(balances[member.id] || 0)),
    0
  );

  // VALIDASI TOTAL PEMBAYARAN
  const paymentDifference = totalPaid - grandTotal;
  const isPaymentBalanced = Math.abs(paymentDifference) < 1;
  const shortage = Math.max(0, grandTotal - totalPaid);
  const overpayment = Math.max(0, totalPaid - grandTotal);

  // TAMBAH ANGGOTA
  function addMember() {
    const name = newMember.trim();
    if (!name) return;

    const id = `member-${Date.now()}`;

    setMembers((current) => [...current, { id, name }]);

    if (!newPaymentPayer) {
      setNewPaymentPayer(id);
    }

    setNewMember("");
  }

  // HAPUS ANGGOTA
  function removeMember(id: string) {
    if (
      !window.confirm(
        "Hapus anggota ini beserta pembayaran dan pesanan terkait?"
      )
    ) {
      return;
    }

    setMembers((current) =>
      current.filter((member) => member.id !== id)
    );

    setItems((current) =>
      current
        .map((item) => ({
          ...item,
          memberIds: item.memberIds.filter((memberId) => memberId !== id),
        }))
        .filter((item) => item.memberIds.length > 0)
    );

    setPayments((current) =>
      current.filter((payment) => payment.paidBy !== id)
    );

    setSelectedMemberIds((current) =>
      current.filter((memberId) => memberId !== id)
    );

    if (newPaymentPayer === id) {
      const nextMember = members.find((member) => member.id !== id);
      setNewPaymentPayer(nextMember?.id || "");
    }
  }

  // TAMBAH ITEM
  function addItem() {
    const name = newItemName.trim();
    const price = Math.round(Number(newItemPrice));

    if (
      !name ||
      !Number.isFinite(price) ||
      price <= 0 ||
      selectedMemberIds.length === 0
    ) {
      return;
    }

    setItems((current) => [
      ...current,
      {
        id: `item-${Date.now()}`,
        name,
        price,
        memberIds: [...selectedMemberIds],
      },
    ]);

    setNewItemName("");
    setNewItemPrice("");
    setSelectedMemberIds([]);
  }

  function removeItem(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function toggleMember(id: string) {
    setSelectedMemberIds((current) =>
      current.includes(id)
        ? current.filter((memberId) => memberId !== id)
        : [...current, id]
    );
  }

  // TAMBAH PEMBAYARAN
  function addPayment() {
    const description = newPaymentDescription.trim();
    const amount = Math.round(Number(newPaymentAmount));

    if (
      !description ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !newPaymentPayer ||
      !members.some((member) => member.id === newPaymentPayer)
    ) {
      return;
    }

    setPayments((current) => [
      ...current,
      {
        id: `payment-${Date.now()}`,
        description,
        amount,
        paidBy: newPaymentPayer,
      },
    ]);

    setNewPaymentDescription("");
    setNewPaymentAmount("");
  }

  function removePayment(id: string) {
    setPayments((current) =>
      current.filter((payment) => payment.id !== id)
    );
  }

  // STATUS PEMBAYARAN UNTUK DIBAGIKAN
  const paymentStatusMessage = isPaymentBalanced
    ? "✅ STATUS: PEMBAYARAN SUDAH SESUAI GRAND TOTAL"
    : paymentDifference < 0
      ? `⚠️ STATUS: PEMBAYARAN MASIH KURANG ${formatRupiah(shortage)}. Nominal ini belum tercatat sebagai pembayaran`
      : `⚠️ STATUS: PEMBAYARAN LEBIH ${formatRupiah(overpayment)}. Periksa kembali nominal pembayaran yang dicatat`;

  // WHATSAPP MESSAGE
  const whatsappMessage = [
    `🧾 *SPLITZY BILL SUMMARY*`,
    ``,
    `📍 *${billName.trim() || "Bill Split"}*`,
    ``,
    `━━━━━━━━━━━━━━━━━━`,
    `🍽️ *DETAIL PESANAN*`,
    ``,
    ...(items.length > 0
      ? items.flatMap((item) => [
          `• *${item.name}*`,
          `  Ditanggung: ${item.memberIds
            .map((id) => members.find((m) => m.id === id)?.name)
            .filter(Boolean)
            .join(", ")}`,
          `  Harga: ${formatRupiah(item.price)}`,
          ``,
        ])
      : ["Belum ada pesanan", ""]),
    `━━━━━━━━━━━━━━━━━━`,
    `💳 *DAFTAR PEMBAYARAN*`,
    ``,
    ...(payments.length > 0
      ? payments.flatMap((payment) => [
          `• ${payment.description}`,
          `  Dibayar oleh: ${
            members.find((m) => m.id === payment.paidBy)?.name || "-"
          }`,
          `  Nominal: ${formatRupiah(payment.amount)}`,
          ``,
        ])
      : ["Belum ada pembayaran yang dicatat", ""]),
    `━━━━━━━━━━━━━━━━━━`,
    `🧮 *RINGKASAN TAGIHAN*`,
    ``,
    `Subtotal: ${formatRupiah(subtotal)}`,
    `Tax / PPN: ${formatRupiah(taxAmount)}`,
    `Service: ${formatRupiah(serviceAmount)}`,
    `*Grand Total: ${formatRupiah(grandTotal)}*`,
    ``,
    `Total sudah dibayar: ${formatRupiah(totalPaid)}`,
    paymentStatusMessage,
    ``,
    `━━━━━━━━━━━━━━━━━━`,
    `👥 *TANGGUNGAN SETIAP ORANG*`,
    ``,
    ...memberTotals.flatMap((member) => {
      const paid =
        memberPayments.find((p) => p.id === member.id)?.paid || 0;

      const balance = balances[member.id] || 0;

      return [
        `👤 *${member.name}*`,
        `  Pesanan: ${formatRupiah(member.subtotal)}`,
        `  Tax: ${formatRupiah(member.tax)}`,
        `  Service: ${formatRupiah(member.service)}`,
        `  *Total tanggungan: ${formatRupiah(member.total)}*`,
        `  Sudah dibayar: ${formatRupiah(paid)}`,
        `  Saldo: ${
          balance > 0
            ? `Menerima ${formatRupiah(balance)}`
            : balance < 0
              ? `Masih harus membayar ${formatRupiah(-balance)}`
              : "Lunas"
        }`,
        ``,
      ];
    }),
    `━━━━━━━━━━━━━━━━━━`,
    `🔄 *INSTRUKSI TRANSFER*`,
    ``,
    ...(transfers.length > 0
      ? transfers.flatMap((transfer) => [
          `• ${
            members.find((m) => m.id === transfer.from)?.name || "-"
          } → ${
            members.find((m) => m.id === transfer.to)?.name || "-"
          }`,
          `  *${formatRupiah(transfer.amount)}*`,
          ``,
        ])
      : ["Belum ada transfer yang perlu dilakukan.", ""]),
    ...(!isPaymentBalanced
      ? [
          `⚠️ Catatan: instruksi transfer di atas dihitung dari pembayaran yang sudah dicatat. Selisih pembayaran belum dialokasikan ke anggota tertentu`,
          ``,
        ]
      : []),
    `━━━━━━━━━━━━━━━━━━`,
    ` _Calculated with Splitzy_`,
  ].join("\n");

  const whatsappUrl =
    `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  // SHARE BOLEH MESKIPUN PEMBAYARAN BELUM SESUAI
  const canShare = members.length > 0 && items.length > 0;

  return (
    <main className="min-h-screen bg-[#f8f8fc] px-4 pb-20 text-slate-900">
      <div className="mx-auto max-w-3xl">
        {/* NAVBAR */}
        <nav className="flex items-center justify-between border-b border-slate-200/70 py-5">
          <a href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-lg font-black text-white">
              S
            </div>
            <span className="text-xl font-extrabold">
              split<span className="text-violet-600">zy.</span>
            </span>
          </a>

          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            ● No account needed
          </span>
        </nav>

        {/* HERO */}
        <header className="py-10 sm:py-12">
          <div className="mb-4 inline-flex rounded-full bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-700">
            ✦ SIMPLE BILL SPLITTING
          </div>

          <h1 className="text-4xl font-black leading-tight sm:text-5xl">
            Split bills,
            <br />
            <span className="text-violet-600">not friendships</span>
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-7 text-slate-500 sm:text-base">
            Add your friends, enter your orders and payments, then let
            Splitzy calculate who pays whom.
          </p>
        </header>

        <div className="space-y-5">
          {/* BILL NAME */}
          <section className={cardClass}>
            <label className="mb-2 block text-sm font-bold">
              Bill name
            </label>
            <input
              value={billName}
              onChange={(e) => setBillName(e.target.value)}
              placeholder="Contoh: Dinner at Sushi Tei"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </section>

          {/* MEMBERS */}
          <section className={cardClass}>
            <SectionHeading
              number="01"
              title="Who's splitting?"
              description="Add everyone joining this bill"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 font-bold text-violet-700">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {member.name}
                  </span>
                  <button
                    onClick={() => removeMember(member.id)}
                    type="button"
                    className="rounded-lg px-2 py-1 text-lg text-slate-400 hover:bg-red-50 hover:text-red-500"
                    aria-label={`Hapus ${member.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                value={newMember}
                onChange={(e) => setNewMember(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addMember();
                }}
                placeholder="Masukkan nama teman..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
              />
              <button
                onClick={addMember}
                type="button"
                className="rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white hover:bg-violet-700"
              >
                + Add member
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-400">
              {members.length} people in this split
            </p>
          </section>

          {/* ITEMS */}
          <section className={cardClass}>
            <SectionHeading
              number="02"
              title="Add your orders"
              description="Enter each item and select who shares it."
            />

            <div className="space-y-3">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  ITEM NAME
                </label>
                <input
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Contoh: Chicken Katsu"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  PRICE (RP)
                </label>
                <input
                  type="number"
                  min="1"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  placeholder="Contoh: 45000"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  WHO ORDERED THIS?
                </label>

                {members.length === 0 ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-700">
                    Tambahkan anggota terlebih dahulu
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {members.map((member) => {
                      const selected = selectedMemberIds.includes(member.id);

                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => toggleMember(member.id)}
                          className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                            selected
                              ? "border-violet-600 bg-violet-600 text-white"
                              : "border-slate-200 bg-white text-slate-600"
                          }`}
                        >
                          {selected ? "✓ " : "+ "}
                          {member.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                onClick={addItem}
                disabled={
                  !newItemName.trim() ||
                  !(Number(newItemPrice) > 0) ||
                  selectedMemberIds.length === 0
                }
                type="button"
                className="w-full rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                + Add item
              </button>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="mb-3 flex justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                <span>Your items ({items.length})</span>
                <span>Price</span>
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 p-6 text-center">
                  <p className="text-2xl">🧾</p>
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    No items added yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Your orders will appear here
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 py-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold">{item.name}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          Ditanggung:{" "}
                          {item.memberIds
                            .map(
                              (id) => members.find((m) => m.id === id)?.name
                            )
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-sm font-bold">
                          {formatRupiah(item.price)}
                        </span>
                        <button
                          onClick={() => removeItem(item.id)}
                          type="button"
                          className="text-lg text-slate-400 hover:text-red-500"
                          aria-label={`Hapus ${item.name}`}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-bold">Items subtotal</span>
                <span className="text-sm font-black text-violet-700">
                  {formatRupiah(subtotal)}
                </span>
              </div>
            </div>
          </section>

          {/* PAYMENTS */}
          <section className={cardClass}>
            <SectionHeading
              number="03"
              title="Who paid what?"
              description="Add every payment separately. Different people can pay different bills"
            />

            <div className="space-y-3">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  PAYMENT DESCRIPTION
                </label>
                <input
                  value={newPaymentDescription}
                  onChange={(e) => setNewPaymentDescription(e.target.value)}
                  placeholder=""
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  AMOUNT (RP)
                </label>
                <input
                  type="number"
                  min="1"
                  value={newPaymentAmount}
                  onChange={(e) => setNewPaymentAmount(e.target.value)}
                  placeholder="Contoh: 150000"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  PAID BY
                </label>
                <select
                  value={newPaymentPayer}
                  onChange={(e) => setNewPaymentPayer(e.target.value)}
                  disabled={members.length === 0}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-400 disabled:opacity-50"
                >
                  <option value="">
                    {members.length === 0
                      ? "Add members first"
                      : "Select who paid"}
                  </option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={addPayment}
                disabled={
                  !newPaymentDescription.trim() ||
                  !(Number(newPaymentAmount) > 0) ||
                  !newPaymentPayer
                }
                type="button"
                className="w-full rounded-xl bg-violet-600 px-5 py-3 text-sm font-bold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                + Add payment
              </button>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="mb-3 flex justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                <span>Payment history ({payments.length})</span>
                <span>Amount</span>
              </div>

              {payments.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 p-6 text-center">
                  <p className="text-2xl">💳</p>
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    No payments added yet
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Add who paid each transaction
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {payments.map((payment) => (
                    <div
                      key={payment.id}
                      className="flex items-center justify-between gap-3 py-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold">
                          {payment.description}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Dibayar oleh:{" "}
                          {members.find((m) => m.id === payment.paidBy)?.name ||
                            "-"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <span className="text-sm font-bold">
                          {formatRupiah(payment.amount)}
                        </span>
                        <button
                          onClick={() => removePayment(payment.id)}
                          type="button"
                          className="text-lg text-slate-400 hover:text-red-500"
                          aria-label="Hapus pembayaran"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-bold">Total paid</span>
                <span className="text-sm font-black text-violet-700">
                  {formatRupiah(totalPaid)}
                </span>
              </div>
            </div>
          </section>

          {/* TAX AND SERVICE */}
          <section className={cardClass}>
            <SectionHeading
              number="04"
              title="Additional charges"
              description="Enter tax and service charge from your bill"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  TAX / PPN (RP)
                </label>
                <input
                  type="number"
                  min="0"
                  value={tax}
                  onChange={(e) => setTax(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-bold text-slate-500">
                  SERVICE CHARGE (RP)
                </label>
                <input
                  type="number"
                  min="0"
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-400"
                />
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tax</span>
                <span>{formatRupiah(taxAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Service</span>
                <span>{formatRupiah(serviceAmount)}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-violet-50 px-4 py-4">
                <span className="font-bold">Grand total</span>
                <span className="text-lg font-black text-violet-700">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>
          </section>

          {/* MEMBER BREAKDOWN */}
          <section className={cardClass}>
            <SectionHeading
              number="05"
              title="Everyone's share"
              description="Compare each person's bill with the amount they already paid."
            />

            {members.length === 0 || items.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                Add members and orders to see the breakdown
              </p>
            ) : (
              <div className="space-y-3">
                {memberTotals.map((member) => {
                  const paid =
                    memberPayments.find((p) => p.id === member.id)?.paid || 0;

                  const balance = balances[member.id] || 0;

                  return (
                    <div
                      key={member.id}
                      className="rounded-2xl border border-slate-100 p-4"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-bold">{member.name}</p>
                        <p className="text-base font-black">
                          {formatRupiah(member.total)}
                        </p>
                      </div>

                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <div className="flex justify-between">
                          <span>Items subtotal</span>
                          <span>{formatRupiah(member.subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Tax share</span>
                          <span>{formatRupiah(member.tax)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Service share</span>
                          <span>{formatRupiah(member.service)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Already paid</span>
                          <span>{formatRupiah(paid)}</span>
                        </div>
                      </div>

                      <div className="mt-3 rounded-xl bg-slate-50 p-3">
                        <div className="flex justify-between gap-2 text-sm">
                          <span className="font-bold">Balance</span>
                          <span
                            className={`font-black ${
                              balance > 0
                                ? "text-emerald-600"
                                : balance < 0
                                  ? "text-red-500"
                                  : "text-slate-600"
                            }`}
                          >
                            {balance > 0
                              ? `Receives ${formatRupiah(balance)}`
                              : balance < 0
                                ? `Pays ${formatRupiah(-balance)}`
                                : "Settled"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SETTLEMENT */}
          <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#29205e] via-[#392b80] to-violet-700 p-6 text-white shadow-xl sm:p-8">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-violet-100">
              FINAL SETTLEMENT
            </span>

            <h2 className="mt-4 text-2xl font-black">Who pays whom?</h2>
            <p className="mt-2 text-sm text-violet-200">
              Splitzy calculates the transfers automatically.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-xs text-violet-200">TOTAL TO PAY</p>
                <p className="mt-2 text-lg font-black">
                  {formatRupiah(totalToPay)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                <p className="text-xs text-violet-200">TOTAL TO RECEIVE</p>
                <p className="mt-2 text-lg font-black">
                  {formatRupiah(totalToReceive)}
                </p>
              </div>
            </div>

            {/* PAYMENT VALIDATION */}
            <div
              className={`mt-4 rounded-xl p-4 text-sm ${
                isPaymentBalanced
                  ? "bg-emerald-500/20 text-emerald-100"
                  : "bg-amber-400/20 text-amber-100"
              }`}
            >
              {isPaymentBalanced ? (
                <p>✓ Total pembayaran sudah sesuai dengan grand total</p>
              ) : paymentDifference < 0 ? (
                <p>
                  ⚠ Pembayaran masih kurang{" "}
                  <strong>{formatRupiah(shortage)}</strong>. Kamu tetap bisa
                  membagikan ringkasan ini agar semua orang tahu kekurangannya
                </p>
              ) : (
                <p>
                  ⚠ Total pembayaran lebih besar{" "}
                  <strong>{formatRupiah(overpayment)}</strong>. Periksa kembali
                  nominal pembayaran. Ringkasan tetap bisa dibagikan
                </p>
              )}
            </div>

            {/* TRANSFERS */}
            <div className="mt-6">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-violet-200">
                Transfer instructions
              </p>

              {transfers.length > 0 ? (
                <div className="space-y-3">
                  {transfers.map((transfer, index) => {
                    const from = members.find((m) => m.id === transfer.from);
                    const to = members.find((m) => m.id === transfer.to);

                    return (
                      <div
                        key={`${transfer.from}-${transfer.to}-${index}`}
                        className="rounded-xl border border-white/10 bg-white/10 p-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold">{from?.name}</p>
                            <p className="mt-1 text-xs text-violet-200">
                              Transfer to {to?.name}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-black">
                            {formatRupiah(transfer.amount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl bg-white/10 p-4 text-sm text-violet-100">
                  Belum ada transfer yang perlu dilakukan
                </p>
              )}
            </div>

            {!isPaymentBalanced && (
              <div className="mt-4 rounded-xl border border-amber-200/20 bg-amber-400/10 p-4 text-sm text-amber-100">
                <p className="font-bold">Perlu diperhatikan</p>
                <p className="mt-1 text-xs leading-5">
                  Instruksi transfer dihitung berdasarkan pembayaran yang
                  sudah dicatat. Selisih pembayaran belum dialokasikan ke
                  anggota tertentu
                </p>
              </div>
            )}

            {isPaymentBalanced && members.length > 0 && (
              <div className="mt-5 rounded-xl border border-white/10 bg-white/10 p-4">
                <p className="text-sm font-bold">
                  {totalToPay === 0
                    ? "Everyone is settled!"
                    : "Settlement summary"}
                </p>
                <p className="mt-1 text-xs leading-5 text-violet-200">
                  {totalToPay === 0
                    ? "Tidak ada anggota yang perlu transfer."
                    : "Ikuti instruksi transfer di atas agar semua anggota lunas."}
                </p>
              </div>
            )}

            {/* WHATSAPP SHARE */}
            <a
              href={canShare ? whatsappUrl : undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!canShare}
              onClick={(e) => {
                if (!canShare) e.preventDefault();
              }}
              className={`mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-4 text-sm font-bold text-white transition hover:bg-emerald-600 ${
                !canShare ? "pointer-events-none opacity-40" : ""
              }`}
            >
              <span className="text-lg">↗</span>
              Share to WhatsApp
            </a>

            <p className="mt-3 text-center text-xs text-violet-200">
              {canShare
                ? isPaymentBalanced
                  ? "Bagikan rincian tagihan dan instruksi transfer ke teman-teman."
                  : "Pembayaran belum sesuai? Tetap bagikan agar semua orang tahu kekurangannya."
                : "Tambahkan anggota dan minimal satu pesanan untuk membagikan bill."}
            </p>
          </section>
        </div>

        <footer className="pt-10 text-center">
          <p className="text-xs text-slate-400">
            Made for easier moments together
          </p>
          <p className="mt-1 text-xs font-bold text-violet-500">splitzy.</p>
        </footer>
      </div>
    </main>
  );
}
