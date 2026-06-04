import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Star, Quote, Loader2 } from 'lucide-react';
import { REVIEWS } from '../constants';
import GlassIcon from './GlassIcon';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';

interface Review {
  id: string;
  author: string;
  rating: number;
  text: string;
  date: string;
}

export default function Testimonials() {
  const [reviews, setReviews] = useState<Review[]>(REVIEWS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'reviews'), (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review));
      if (items.length > 0) {
        setReviews(items);
      }
      setIsLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'reviews');
      setIsLoading(false);
    });
    return () => unsub();
  }, []);

  return (
    <section id="reviews" className="py-32 bg-warm-bg relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-royal-blue/5 rounded-full blur-[100px] -mr-48 -mt-48" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-majestic-gold/5 rounded-full blur-[100px] -ml-48 -mb-48" />

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="text-center mb-20">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl glass mb-6">
            <Star className="w-4 h-4 text-majestic-gold fill-majestic-gold" />
            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Guest Experiences</span>
          </div>
          <h2 className="text-6xl md:text-7xl font-black text-slate-900 mb-6 tracking-tighter">
            Majestic <span className="text-gradient">Voices</span>
          </h2>
          <p className="text-slate-500 max-w-xl mx-auto text-lg font-medium">
            Real stories from our esteemed guests who have celebrated their most precious moments with us.
          </p>
        </div>

        {isLoading && reviews.length === 0 ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-royal-blue" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {reviews.map((review, i) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass p-10 rounded-[3rem] relative group hover:shadow-2xl transition-all duration-500"
              >
                <div className="absolute -top-6 -right-6">
                  <GlassIcon 
                    icon={Quote} 
                    size="sm" 
                    className="bg-royal-blue shadow-royal-blue/20" 
                    iconClassName="text-white" 
                  />
                </div>

                <div className="flex gap-1 mb-6">
                  {[...Array(5)].map((_, starI) => (
                    <Star 
                      key={starI} 
                      className={`w-4 h-4 ${starI < review.rating ? 'text-majestic-gold fill-majestic-gold' : 'text-slate-200'}`} 
                    />
                  ))}
                </div>

                <p className="text-slate-600 font-medium leading-relaxed mb-8 italic">
                  "{review.text}"
                </p>

                <div className="flex items-center gap-4 border-t border-slate-100 pt-6">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-royal-blue to-majestic-gold flex items-center justify-center text-white font-black text-lg shadow-lg">
                    {review.author[0]}
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 leading-none">{review.author}</h4>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{review.date}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
