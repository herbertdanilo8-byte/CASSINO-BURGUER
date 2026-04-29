/* ============================================
   CASSINO BURGER — script.js
   Carrinho · WhatsApp · Animações
   ============================================ */

'use strict';

// ===== NÚMERO DO WHATSAPP =====
// Troque pelo número real (apenas dígitos, com DDI)
const WHATSAPP_NUMBER = '5583999999999';

// ===== ESTADO DO CARRINHO =====
let cart = []; // [{nome, preco, qty}]

/* ─────────────────────────────────────────────
   1. NAVEGAÇÃO POR CATEGORIAS
───────────────────────────────────────────── */
const catBtns   = document.querySelectorAll('.cat-btn');
const categorias = document.querySelectorAll('.categoria');

catBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.cat;

    // Atualiza botões
    catBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Mostra seção correta
    categorias.forEach(sec => {
      sec.classList.remove('active');
      if (sec.id === target) {
        sec.classList.add('active');
        // Re-aciona observer para animações
        observeCards(sec);
      }
    });

    // Scroll suave para a seção de produtos
    document.querySelector('.produtos-section')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

/* ─────────────────────────────────────────────
   2. ANIMAÇÕES — SCROLL REVEAL (Intersection Observer)
───────────────────────────────────────────── */
function observeCards(container) {
  const cards = container.querySelectorAll('.card:not(.visible)');
  if (!cards.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        // Efeito cascata: delay progressivo
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, i * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  cards.forEach(card => observer.observe(card));
}

// Inicializa para a categoria ativa ao carregar
document.querySelectorAll('.categoria.active').forEach(sec => observeCards(sec));

/* ─────────────────────────────────────────────
   3. CARRINHO — ADICIONAR / REMOVER / ATUALIZAR
───────────────────────────────────────────── */

/**
 * Adiciona item ao carrinho.
 * @param {string} nome  - Nome do produto
 * @param {number} preco - Preço unitário
 */
function addToCart(nome, preco) {
  const existing = cart.find(i => i.nome === nome);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ nome, preco, qty: 1 });
  }
  renderCart();
  showToast(`✅ ${nome} adicionado!`);
}

/**
 * Altera a quantidade de um item.
 * @param {string} nome  - Nome do produto
 * @param {number} delta - +1 ou -1
 */
function changeQty(nome, delta) {
  const item = cart.find(i => i.nome === nome);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.nome !== nome);
  }
  renderCart();
}

/**
 * Remove item completamente.
 * @param {string} nome - Nome do produto
 */
function removeItem(nome) {
  cart = cart.filter(i => i.nome !== nome);
  renderCart();
}

/**
 * Limpa o carrinho inteiro.
 */
function limparCarrinho() {
  if (!cart.length) return;
  if (confirm('Deseja limpar toda a comanda?')) {
    cart = [];
    renderCart();
    showToast('🗑️ Comanda limpa!');
  }
}

/* ─────────────────────────────────────────────
   4. RENDERIZAÇÃO DO CARRINHO
───────────────────────────────────────────── */
function renderCart() {
  const itemsEl  = document.getElementById('cartItems');
  const footerEl = document.getElementById('cartFooter');
  const countEl  = document.getElementById('cartCount');
  const totalEl  = document.getElementById('cartTotal');

  // Contagem total de itens
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  countEl.textContent = totalQty;

  if (!cart.length) {
    // Carrinho vazio
    itemsEl.innerHTML = `
      <div class="cart-empty">
        <span>🎰</span>
        <p>Sua comanda está vazia!</p>
        <small>Adicione itens do cardápio</small>
      </div>`;
    footerEl.style.display = 'none';
    return;
  }

  footerEl.style.display = 'flex';

  // Renderiza itens
  itemsEl.innerHTML = cart.map(item => {
    const sub = item.preco * item.qty;
    return `
      <div class="cart-item">
        <div>
          <div class="cart-item-name">${item.nome}</div>
          <div class="cart-item-price">R$ ${formatBRL(item.preco)} / un.</div>
        </div>
        <div class="qty-ctrl">
          <button class="qty-btn" onclick="changeQty('${escapeName(item.nome)}', -1)">−</button>
          <span class="qty-num">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty('${escapeName(item.nome)}', 1)">+</button>
        </div>
        <div class="cart-item-sub">R$ ${formatBRL(sub)}</div>
        <button class="btn-remove" onclick="removeItem('${escapeName(item.nome)}')" title="Remover">✕</button>
      </div>`;
  }).join('');

  // Total geral
  const total = cart.reduce((sum, i) => sum + i.preco * i.qty, 0);
  totalEl.textContent = `R$ ${formatBRL(total)}`;
}

/* ─────────────────────────────────────────────
   5. PAINEL DO CARRINHO — TOGGLE
───────────────────────────────────────────── */
function toggleCart() {
  const panel   = document.getElementById('cartPanel');
  const overlay = document.getElementById('cartOverlay');
  panel.classList.toggle('open');
  overlay.classList.toggle('open');
  document.body.style.overflow = panel.classList.contains('open') ? 'hidden' : '';
}

/* ─────────────────────────────────────────────
   6. FINALIZAR PEDIDO → WHATSAPP
───────────────────────────────────────────── */
function finalizarPedido() {
  if (!cart.length) {
    showToast('⚠️ Adicione itens antes de finalizar!');
    return;
  }

  const endereco = document.getElementById('enderecoInput').value.trim();
  const total    = cart.reduce((sum, i) => sum + i.preco * i.qty, 0);

  // Monta lista de itens
  const itensTexto = cart
    .map(i => `- ${i.nome} (${i.qty}x) — R$ ${formatBRL(i.preco * i.qty)}`)
    .join('\n');

  // Monta mensagem formatada
  let msg = `🧾 *Pedido - Cassino Burger* 🍔\n\n`;
  msg += `📌 *Itens:*\n${itensTexto}\n\n`;
  msg += `💰 *Total: R$ ${formatBRL(total)}*\n`;

  if (endereco) {
    msg += `\n📍 *Endereço:* ${endereco}`;
  } else {
    msg += `\n📍 Endereço: (não informado)`;
  }

  msg += `\n\n_Pedido feito pelo catálogo digital Cassino Burger_ 🎰`;

  // Abre WhatsApp
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  window.open(url, '_blank');
}

/* ─────────────────────────────────────────────
   7. UTILITÁRIOS
───────────────────────────────────────────── */

/** Formata número como moeda brasileira (ex: 22,00) */
function formatBRL(value) {
  return value.toFixed(2).replace('.', ',');
}

/**
 * Escapa aspas simples no nome para uso seguro em onclick inline.
 * @param {string} name
 * @returns {string}
 */
function escapeName(name) {
  return name.replace(/'/g, "\\'");
}

/** Exibe toast de feedback */
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

/* ─────────────────────────────────────────────
   8. BANNER — BOTÃO "PEÇA AGORA" ABRE CARDÁPIO
───────────────────────────────────────────── */
// O botão já usa href="#categorias" no HTML, mas garantimos smooth scroll
document.querySelector('.btn-main')?.addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('categorias')?.scrollIntoView({ behavior: 'smooth' });
});

/* ─────────────────────────────────────────────
   9. INICIALIZAÇÃO
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  renderCart();

  // Anima o banner ao carregar
  const bannerContent = document.querySelector('.banner-content');
  if (bannerContent) {
    bannerContent.style.opacity = '0';
    bannerContent.style.transform = 'translateY(30px)';
    bannerContent.style.transition = 'opacity .7s ease, transform .7s ease';
    requestAnimationFrame(() => {
      setTimeout(() => {
        bannerContent.style.opacity = '1';
        bannerContent.style.transform = 'translateY(0)';
      }, 100);
    });
  }
});
