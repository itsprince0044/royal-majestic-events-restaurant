import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, Wand2, Loader2, Download } from 'lucide-react';
import { planEvent } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import { jsPDF } from 'jspdf';

interface AiPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AiPlannerModal({ isOpen, onClose }: AiPlannerModalProps) {
  const [aiInput, setAiInput] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleAiPlan = async () => {
    if (!aiInput.trim() || isAiLoading) return;
    setIsAiLoading(true);
    try {
      const result = await planEvent(aiInput);
      setAiResult(result);
    } catch (err) {
      console.error('AI Planning error:', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!aiResult) return;
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // 1. Cover Page - Dark Navy and Gold Theme
    doc.setFillColor(10, 15, 36); // Slate-950 Navy
    doc.rect(0, 0, 210, 297, 'F');
    
    // Gold borders
    doc.setDrawColor(222, 152, 66); // Majestic Gold (#DE9842 / RGB(222, 152, 66))
    doc.setLineWidth(1.5);
    doc.rect(5, 5, 200, 287, 'D');
    doc.setLineWidth(0.5);
    doc.rect(7, 7, 196, 283, 'D');

    // Title
    doc.setTextColor(222, 152, 66);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(28);
    doc.text('ROYAL MAJESTIC', 105, 70, { align: 'center' });
    
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('EVENTS & RESTAURANT | KATHMANDU, NEPAL', 105, 80, { align: 'center' });
    
    doc.setDrawColor(222, 152, 66);
    doc.line(70, 88, 140, 88);
    
    doc.setTextColor(222, 152, 66);
    doc.setFontSize(18);
    doc.setFont('Helvetica', 'bold');
    doc.text('Auspicious Celebration Proposal', 105, 120, { align: 'center' });
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.setFont('Helvetica', 'normal');
    doc.text(`Created on: ${new Date().toLocaleDateString()}`, 105, 135, { align: 'center' });
    
    const splitDesc = doc.splitTextToSize(
      `Humbly presented proposal for your grand celebration, designed with traditional Nepali hospitality ("Atithi Devo Bhava") and world-class luxury features.`,
      140
    );
    doc.text(splitDesc, 105, 160, { align: 'center' });
    
    // Cover Footer
    doc.setTextColor(222, 152, 66);
    doc.setFontSize(9);
    doc.text('TINKUNE, KATHMANDU | +977-1-4XXXXXX | WWW.ROYALMAJESTIC.COM.NP', 105, 270, { align: 'center' });
    
    // 2. Page 2+: Proposal Details - Clean White & Gold theme
    doc.addPage();
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, 210, 297, 'F');
    
    // Page 2 gold borders
    doc.setDrawColor(222, 152, 66);
    doc.setLineWidth(1);
    doc.rect(8, 8, 194, 281, 'D');
    
    // Header Bar
    doc.setFillColor(10, 15, 36);
    doc.rect(8, 8, 194, 25, 'F');
    doc.setTextColor(222, 152, 66);
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.text('ROYAL MAJESTIC PROPOSAL', 15, 24);
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont('Helvetica', 'normal');
    doc.text('Traditional Hospitality & Modern Luxury', 190, 24, { align: 'right' });
    
    doc.setTextColor(30, 41, 59); // Slate-800
    doc.setFontSize(11);
    
    // Clean markdown characters
    const cleanContent = aiResult
      .replace(/#{1,6}\s+/g, '') // Remove headers
      .replace(/\*{1,2}/g, '') // Remove bold asterisks
      .replace(/`{1,3}/g, '') // Remove code blocks
      .replace(/-\s+/g, '• '); // List conversion
      
    const splitContent = doc.splitTextToSize(cleanContent, 170);
    
    let yPos = 48;
    for (let i = 0; i < splitContent.length; i++) {
      if (yPos > 270) {
        doc.addPage();
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, 210, 297, 'F');
        doc.setDrawColor(222, 152, 66);
        doc.setLineWidth(1);
        doc.rect(8, 8, 194, 281, 'D');
        
        doc.setFillColor(10, 15, 36);
        doc.rect(8, 8, 194, 25, 'F');
        doc.setTextColor(222, 152, 66);
        doc.setFontSize(14);
        doc.setFont('Helvetica', 'bold');
        doc.text('ROYAL MAJESTIC PROPOSAL', 15, 24);
        
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(9);
        doc.setFont('Helvetica', 'normal');
        doc.text('Traditional Hospitality & Modern Luxury', 190, 24, { align: 'right' });
        
        doc.setTextColor(30, 41, 59);
        doc.setFontSize(11);
        yPos = 48;
      }
      doc.text(splitContent[i], 20, yPos);
      yPos += 6;
    }
    
    doc.save('Royal_Majestic_Event_Plan.pdf');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-white rounded-[3rem] max-w-2xl w-full max-h-[80vh] overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="p-8 bg-gradient-to-r from-royal-blue to-majestic-gold text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Wand2 className="w-6 h-6" />
                <h3 className="text-2xl font-black tracking-tight text-white">AI Event Planner</h3>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto space-y-8">
              <div className="space-y-4">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Describe your dream event</label>
                <textarea
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="E.g. A royal wedding for 200 guests with a traditional Nepali theme and multi-cuisine buffet..."
                  className="w-full h-32 bg-slate-50 border-2 border-transparent focus:border-royal-blue/20 rounded-2xl px-6 py-4 outline-none transition-all font-medium text-slate-800 resize-none"
                />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAiPlan}
                  disabled={!aiInput.trim() || isAiLoading}
                  className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl disabled:opacity-50"
                >
                  {isAiLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Sparkles className="w-5 h-5" /> Plan My Event</>}
                </motion.button>
              </div>

              {aiResult && (
                <div className="space-y-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-8 rounded-[2rem] bg-royal-blue/5 border border-royal-blue/10"
                  >
                    <div className="prose prose-sm prose-slate max-w-none text-slate-900 prose-headings:text-slate-950 prose-p:text-slate-900 prose-li:text-slate-900">
                      <ReactMarkdown>{aiResult}</ReactMarkdown>
                    </div>
                  </motion.div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleDownloadPdf}
                    className="w-full bg-gradient-to-r from-royal-blue to-majestic-gold text-white py-4.5 rounded-2xl font-black flex items-center justify-center gap-3 shadow-xl"
                  >
                    <Download className="w-5 h-5" /> Download Proposal PDF
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
