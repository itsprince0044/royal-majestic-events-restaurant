import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { MENU_DATA } from "../constants";

const getAIInstance = () => {
  let apiKey = "";
  try {
    if (typeof process !== "undefined" && process.env) {
      apiKey = process.env.GEMINI_API_KEY || "";
    }
  } catch (e) {
    // Ignore error in browser context
  }
  
  if (!apiKey) {
    console.warn("GEMINI_API_KEY is not defined or cannot be accessed on the client. Some AI features will use fallbacks.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export async function generateDescription(type: 'menu' | 'event', keywords: string) {
  try {
    const ai = getAIInstance();
    if (!ai) return `A majestic ${type} experience crafted with ${keywords}.`;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `Generate a professional and appetizing description for a ${type} item based on these keywords: ${keywords}. 
      The description should be concise (2-3 sentences) and fit the "Royal Majestic" theme of a high-end restaurant and event venue.`,
    });
    return response.text?.trim() || `A majestic ${type} experience crafted with ${keywords}.`;
  } catch (error) {
    console.error("Error generating description:", error);
    return `A majestic ${type} experience crafted with ${keywords}.`;
  }
}

export async function getSmartRecommendations(userOrders: string[] = []) {
  // Default fallback recommendations (Chef's Specials)
  const fallbackRecs = MENU_DATA.filter(item => item.isChefSpecial).slice(0, 3);
  if (fallbackRecs.length === 0) return MENU_DATA.slice(0, 3);

  try {
    const response = await fetch("/api/recommendations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userOrders,
        menuData: MENU_DATA
      })
    });

    if (!response.ok) {
      console.warn("Backend recommendations API failed, using fallback.");
      return fallbackRecs;
    }

    const data = await response.json();
    if (data.recommendations && Array.isArray(data.recommendations) && data.recommendations.length > 0) {
      const filtered = MENU_DATA.filter(item => data.recommendations.includes(item.id));
      return filtered.length > 0 ? filtered : fallbackRecs;
    }

    return fallbackRecs;
  } catch (error) {
    console.error("Error fetching recommendations from backend:", error);
    return fallbackRecs;
  }
}

export function createChatSession() {
  const ai = getAIInstance();
  if (!ai) {
    // Return a mock chat session or handle it in the UI
    return {
      sendMessage: async () => ({ text: "I'm currently in offline mode. Please configure the API key to chat with me!" })
    } as any;
  }

  return ai.chats.create({
    model: "gemini-2.0-flash",
    config: {
      systemInstruction: `You are the "Majestic Royal" AI Assistant. 
      You help users with restaurant reservations, event bookings (weddings, birthdays, corporate), and menu suggestions.
      Be professional, polite, and helpful. 
      Venue Info: Majestic Royal is a premium restaurant and event venue in Nepal.
      Menu items: ${JSON.stringify(MENU_DATA.map(i => ({ name: i.name, price: i.price, category: i.category })))}.
      If a user wants to book, guide them to the booking section or ask for their details (name, date, time, guests, type).`,
    },
  });
}

export async function planEvent(description: string) {
  try {
    const ai = getAIInstance();
    if (!ai) {
      const descLower = description.toLowerCase();
      let eventType = "Grand Celebration";
      if (descLower.includes("wed")) eventType = "Traditional Royal Wedding";
      else if (descLower.includes("birth")) eventType = "Majestic Birthday Celebration";
      else if (descLower.includes("corp") || descLower.includes("seminar") || descLower.includes("meet")) eventType = "Premium Corporate Event";

      let guestCount = "Custom Group Size";
      const matches = descLower.match(/\b\d{2,4}\b/);
      if (matches) {
        guestCount = `${matches[0]} Guests`;
      } else if (descLower.includes("200")) {
        guestCount = "200 Guests";
      }

      return `### **Royal Majestic ${eventType} Proposal**

#### **1. Auspicious Greeting & Welcoming Introduction**
Namaste and warm greetings from Royal Majestic Events & Restaurant, Tinkune, Kathmandu. We are deeply honored to assist you with planning your auspicious celebration. In the spirit of **"Atithi Devo Bhava"** (Guest is God), our team is dedicated to orchestrating a flawless, premium experience tailored to your requirements: **"${description}"**.

#### **2. Traditional Rituals & Cultural Elements**
* **Traditional Welcome**: Red carpet entrance decorated with Doko floral baskets, authentic Nepali Panche Baaja (live musical troupe), and warm welcome tikas.
* **Vedic Mandap / Stage setup**: A beautifully crafted ceremonial stage adorned with fresh Sayapatri (marigold) and Makhamali garlands, oil-lit brass Diyos, and custom backdrops.
* **Cultural Programs**: Optional traditional Nepali folk dance performances or acoustic background flute music.

#### **3. Bespoke Royal Menu Suggestions (for ${guestCount})**
* **Welcome Appetizers**: Spiced Veg/Chicken Momo, Mutton/Chicken Sekuwa, paneer tikka, and traditional spiced potato salad.
* **Main Banquet Course**: High-end Thakali Feast featuring premium Basmati rice, slow-cooked black lentils (Kalo Dal), Gundruk-Bhatmas sandheko, organic local ghee, wild boar curry, and seasonal vegetable sag.
* **Desserts**: Hot Lalmohan with vanilla ice cream, traditional saffron rice pudding (Kheer), and seasonal fruit platters.

#### **4. Elegant Ambience & Visual Theme**
* **State-of-the-Art Venue**: Seamless centralized air-conditioning, premium audio-visual equipment, and flexible seating layouts (round tables with gold-bordered satin covers).
* **VIP Services**: Dedicated bridal/green suite, professional event coordinator, valets, and security personnel.

#### **5. Humble Closing Remarks**
We are fully committed to creating a memorable celebration for you and your family. Let us handle every detail with devotion and care.`;
    }

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `You are the master traditional Nepali cultural event planner for "Royal Majestic Events & Restaurant" (Kathmandu, Nepal).
      Plan an event based on this description: "${description}".
      
      You must respond in an authentic, humble, polite, traditional Nepali cultural event planner tone. Start with a warm, respectful greeting (e.g., "Namaste and warm greetings from Royal Majestic. We are deeply honored to assist you with your auspicious celebration..."). Refer to traditional Nepali guest hospitality values like "Atithi Devo Bhava" (Guest is God).
      
      Structure your response elegantly:
      1. **Auspicious Greeting & Welcoming Introduction**: A highly polite, humble opening expressing joy to host them.
      2. **Traditional Rituals & Cultural Elements**: Explain how we will arrange traditional customs (e.g., Diyo oil lamps, Sayapatri/marigold garlands, traditional music like Panchai Baaja, brass containers/Kalash).
      3. **Bespoke Royal Menu Suggestions**: Recommend curated items from our menu selection (e.g., Thakali Thali, Momo, Sekuwa) cooked with pure Himalayan ingredients.
      4. **Elegant Ambience & Visual Theme**: Describe how our venue will be decorated to match the project theme.
      5. **Humble Closing Remarks**: Reiterate our dedication to making their event truly royal and memorable.
      
      Maintain a world-class, corporate, professional, and humble polite tone throughout. Use clean markdown formatting.`,
    });
    return response.text || "Failed to plan event.";
  } catch (error) {
    console.error("Error planning event:", error);
    return "Error planning event.";
  }
}
