import React from 'react';
import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
}

export default function SEO({ 
  title = "Royal Majestic Events & Restaurant - Where Dining Meets Celebration", 
  description = "Experience the majestic blend of traditional Nepali warmth and ultra-modern culinary excellence in the heart of the city.",
  keywords = "restaurant, luxury dining, nepali food, events venue, royal majestic"
}: SEOProps) {
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      
      {/* Open Graph / Facebook */}
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      
      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      
      {/* Theme Color */}
      <meta name="theme-color" content="#FDFCF8" />
    </Helmet>
  );
}
