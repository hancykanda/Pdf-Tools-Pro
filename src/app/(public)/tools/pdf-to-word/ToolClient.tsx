'use client';

import { useState } from 'react';
import { FileEdit, Upload, Download, CheckCircle2, AlertCircle, Info, LayoutTemplate, AlignLeft } from 'lucide-react';
import { useToolState } from '@/hooks/useToolState';
import {
  ToolPageShell,
  ToolCard,
  ToolUploadZone,
  ToolPrimaryButton,
  ToolSecondaryButton,
  ToolAlert,
  StepIndicator,
  RelatedTools,
} from '@/components/layout';
import { Spinner } from '@/components/ui/Spinner';
import { ProcessingModal } from '@/components/layout';

export default function PdfToWordPage() {
  const [docxUrl, setDocxUrl] = useState<string>('');
  const [docxName, setDocxName] = useState<string>('converted.docx');
  const [mode, setMode] = useState<'layout' | 'text'>('layout');
  const {
    step,
    setStep,
    file,
    setFile,
        setResult,
    countdown,
    setCountdown,
    isProcessing,
    setIsProcessing,
    error,
    setError,
        setSuccess,
    goToOptions,
    goToDownload,
    resetAll,
  } = useToolState<Record<string, unknown>>();

  const handleFile = (selected: File | null) => {
    if (selected && selected.type === 'application/pdf') {
      setFile(selected);
      setError(null);
      setSuccess(false);
      setDocxUrl('');
    } else {
      setError('Please upload a valid PDF file');
    }
  };

  const handleContinueToOptions = () => {
    if (!file) {
      setError('Please select a file to continue');
      return;
    }
    setError(null);
    goToOptions();
  };

  const handleExtract = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', mode);

      const res = await fetch('/api/tools/pdf-to-word', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Conversion failed');
      }

      const blob = await res.blob();
      if (blob.size === 0) throw new Error('Conversion produced an empty file');

      const url = URL.createObjectURL(blob);
      const baseName = file?.name?.replace(/\.[^/.]+$/, '') || 'document';
      setDocxUrl(url);
      setDocxName(`${baseName}.docx`);
      setResult(baseName);
      setSuccess(true);
      startCountdown();
      goToDownload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to convert PDF to Word');
    } finally {
      setIsProcessing(false);
    }
  };

  const startCountdown = () => {
    let remaining = 10;
    setCountdown(remaining);
    const timer = setInterval(() => {
      remaining -= 1;
      setCountdown(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
      }
    }, 1000);
    return timer;
  };

  const handleDownload = () => {
    if (!docxUrl || countdown > 0) return;

    const link = document.createElement('a');
    link.href = docxUrl;
    link.download = docxName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes: string[] = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <ToolPageShell slug="pdf-to-word" title="PDF to Word" description="Convert a PDF into an editable Word (.docx) document." icon={FileEdit} popular>
      <div className="max-w-3xl mx-auto">
        <StepIndicator currentStep={step} />
        <ProcessingModal open={isProcessing} />
        <div key={step} className="animate-slide-up">

        {step === 'upload' && (
          <div className="space-y-6">
            <ToolCard>
              <div className="text-center mb-6">
                <h2 className="font-display font-bold text-xl text-brand-dark mb-2">
                  Upload Your PDF
                </h2>
                <p className="text-sm text-gray-500">
                  Select a PDF file to extract text from
                </p>
              </div>

              {!file ? (
                <ToolUploadZone
                  icon={Upload}
                  title="Drop a PDF file here"
                  subtitle="or click to browse from your computer"
                  accept="application/pdf"
                  onFiles={(files) => handleFile(files?.[0] || null)}
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-[#fbf2f5] border border-[#ecd8e1] rounded-2xl">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-[#5c0632]" />
                      <span className="text-sm font-semibold text-[#5c0632]">
                        {file.name}
                      </span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {formatSize(file.size)}
                    </span>
                  </div>

                  <button
                    onClick={() => { setFile(null); setError(null); }}
                    className="text-xs font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 inline-flex min-h-[40px] items-center px-3 py-1.5 rounded-lg transition-all cursor-pointer"
                  >
                    Remove and select another file
                  </button>
                </div>
              )}

              {error && (
                <div className="mt-4">
                  <ToolAlert type="error">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </ToolAlert>
                </div>
              )}
            </ToolCard>

            <div className="flex justify-end">
              <ToolPrimaryButton
                onClick={handleContinueToOptions}
                disabled={!file}
                className="min-w-[160px]"
              >
                Continue to Options
                <Download className="w-4 h-4" />
              </ToolPrimaryButton>
            </div>
          </div>
        )}

        {step === 'options' && (
          <div className="space-y-6">
            <ToolCard>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-display font-bold text-xl text-brand-dark mb-1">
                    Conversion Settings
                  </h2>
                  <p className="text-sm text-gray-500">
                    Choose how the Word document should be built
                  </p>
                </div>
                <button
                  onClick={() => setStep('upload')}
                  className="inline-flex min-h-[40px] items-center text-xs font-semibold text-gray-500 hover:text-brand-red transition-colors cursor-pointer"
                >
                  ← Back to Upload
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl">
                  <div className="p-3 bg-white border border-gray-100 rounded-xl text-brand-red">
                    <FileEdit className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-brand-dark truncate">
                      {file?.name}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {formatSize(file?.size || 0)}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                    Output style
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setMode('layout')}
                      className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                        mode === 'layout'
                          ? 'border-brand-red bg-red-50/50'
                          : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-brand-dark">
                        <LayoutTemplate className="w-4 h-4 text-brand-red" />
                        Preserve layout
                      </span>
                      <span className="block text-xs text-gray-500 mt-1 leading-relaxed">
                        Keeps columns, tables and positioning as close to the PDF as possible.
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('text')}
                      className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                        mode === 'text'
                          ? 'border-brand-red bg-red-50/50'
                          : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-brand-dark">
                        <AlignLeft className="w-4 h-4 text-brand-red" />
                        Editable text flow
                      </span>
                      <span className="block text-xs text-gray-500 mt-1 leading-relaxed">
                        Plain, reflowable paragraphs that are easiest to edit in Word.
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                  <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                  <p className="text-xs text-blue-700 leading-relaxed">
                    {mode === 'layout'
                      ? 'Layout mode rebuilds tables and text frames with pdf2docx so the page looks like the original.'
                      : 'Text mode imports the PDF through LibreOffice Writer, producing clean editable paragraphs.'}
                  </p>
                </div>
              </div>
            </ToolCard>

            <div className="flex justify-end gap-3">
              <ToolSecondaryButton onClick={() => setStep('upload')}>
                Back
              </ToolSecondaryButton>
              <ToolPrimaryButton onClick={handleExtract} loading={isProcessing}>
                {isProcessing ? (
                  <>
                    <Spinner size={24} color="#ffffff" className="shrink-0" />
                    <span>Converting...</span>
                  </>
                ) : (
                  <>
                    <FileEdit className="w-5 h-5 shrink-0" />
                    <span>Convert to Word</span>
                  </>
                )}
              </ToolPrimaryButton>
            </div>
          </div>
        )}

        {step === 'download' && (
          <div className="space-y-6">
            <ToolCard className="text-center py-12 sm:py-16">
              <div className="w-20 h-20 bg-[#fbf2f5] rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-[#5c0632]" />
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-brand-dark mb-3">
                Converted to Word Successfully!
              </h2>
              <p className="text-gray-500 text-sm sm:text-base mb-8 max-w-md mx-auto leading-relaxed">
                Your PDF is now an editable Word document. Download it below.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md mx-auto mb-8">
                <ToolPrimaryButton onClick={handleDownload} disabled={countdown > 0} className="flex-1">
                  {countdown > 0 ? (
                    <>
                      <Spinner size={24} color="#ffffff" className="shrink-0" />
                      <span>Please wait {countdown}s...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5 shrink-0" />
                      <span>Download Word</span>
                    </>
                  )}
                </ToolPrimaryButton>
                <ToolSecondaryButton onClick={resetAll} className="flex-1">
                  <Upload className="w-5 h-5 shrink-0" />
                  <span>Convert Another</span>
                </ToolSecondaryButton>
              </div>

              {docxUrl && (
                <div className="text-left">
                  <h3 className="font-display font-semibold text-lg text-brand-dark mb-3">
                    Ready to download
                  </h3>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <p className="text-sm text-gray-700">
                      Your PDF has been converted to an editable Word document
                      (<span className="font-semibold">{docxName}</span>). Click
                      &ldquo;Download Word&rdquo; to save the <code>.docx</code> file.
                    </p>
                  </div>
                </div>
              )}
            </ToolCard>

            <RelatedTools currentTool="pdf-to-word" />
          </div>
        )}
      </div>
        </div>
    </ToolPageShell>
  );
}
