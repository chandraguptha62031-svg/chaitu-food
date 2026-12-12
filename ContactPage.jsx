import React, { useState } from 'react';
import { Phone, Clock, MessageCircle, MapPin, Send, CheckCircle2 } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export default function ContactPage() {
  const { settings } = useSettings();
  const [form, setForm] = useState({ name: '', mobile: '', message: '' });
  const [sent, setSent] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    const text = `Hello CHAITU FOODS!\nName: ${form.name}\nMobile: ${form.mobile}\nMessage: ${form.message}`;
    window.open(
      `https://wa.me/91${settings.contactPhone}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
    setSent(true);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-xs font-bold uppercase tracking-widest text-orange-600">
          Get In Touch
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-stone-900 mt-1">
          Contact {settings.restaurantName}
        </h1>
        <p className="text-stone-500 mt-2">
          Questions about your table booking, bulk catering, or active food order? Reach us
          instantly by phone or WhatsApp.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-stone-200 p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900">Phone & Order Desk</h3>
              <a
                href={`tel:${settings.contactPhone}`}
                className="text-lg font-extrabold text-orange-600 hover:underline block mt-1"
              >
                +91 {settings.contactPhone}
              </a>
              <p className="text-xs text-stone-500 mt-1">Direct restaurant counter support</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900">Opening Hours</h3>
              <p className="text-stone-800 font-semibold mt-1">{settings.openingHours}</p>
              <p className="text-xs text-stone-500 mt-1">Open all 7 days of the week</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900">WhatsApp Support</h3>
              <p className="text-sm text-stone-500 mt-1">
                Fast responses for order updates, custom requests, and table inquiries.
              </p>
              <a
                href={`https://wa.me/91${settings.contactPhone}?text=${encodeURIComponent(
                  'Hello CHAITU FOODS! I need assistance.'
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 mt-3 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                Open WhatsApp Chat
              </a>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-stone-100 text-stone-700 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-stone-900">Dine-in & Takeaway</h3>
              <p className="text-sm text-stone-500 mt-1">
                Tables 01–10 available for QR dine-in ordering, plus express takeaway & home
                delivery.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-stone-200 p-6 sm:p-8 shadow-sm">
          <h2 className="font-display text-2xl font-bold text-stone-900 mb-2">
            Send a Message via WhatsApp
          </h2>
          <p className="text-sm text-stone-500 mb-6">
            Fill out your details below and we will open a direct WhatsApp message with our team.
          </p>

          {sent && (
            <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-emerald-800 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>WhatsApp chat opened! Our team will respond shortly.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Your Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Rahul Kumar"
                className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">
                Mobile Number
              </label>
              <input
                type="tel"
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder="9876543210"
                className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-1.5">Message</label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="How can we help you today?"
                className="w-full px-4 py-3 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send on WhatsApp</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
