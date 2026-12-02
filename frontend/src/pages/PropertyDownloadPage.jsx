import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bath, BedDouble, Building2, Download, MapPin, Maximize2 } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import api from '../services/api';

const imageToJpeg = (url) => new Promise((resolve, reject) => {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => {
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    try { resolve({ data: canvas.toDataURL('image/jpeg', 0.86), width: canvas.width, height: canvas.height, canvas }); }
    catch (error) { reject(error); }
  };
  image.onerror = () => reject(new Error('Property image could not be loaded'));
  image.src = url;
});

const coverImageData = (image, targetRatio) => {
  const source = image.canvas;
  const sourceRatio = source.width / source.height;
  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = source.width;
  let sourceHeight = source.height;
  if (sourceRatio > targetRatio) {
    sourceWidth = source.height * targetRatio;
    sourceX = (source.width - sourceWidth) / 2;
  } else {
    sourceHeight = source.width / targetRatio;
    sourceY = (source.height - sourceHeight) / 2;
  }
  const output = document.createElement('canvas');
  output.width = 1600;
  output.height = Math.round(output.width / targetRatio);
  output.getContext('2d').drawImage(source, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, output.width, output.height);
  return output.toDataURL('image/jpeg', 0.88);
};

export default function PropertyDownloadPage() {
  const { id } = useParams();
  const location = useLocation();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const fromAdmin = new URLSearchParams(location.search).get('from') === 'admin';
  const backTo = fromAdmin ? '/admin/real-estate' : `/real-estate/${id}`;
  useEffect(() => { api.get(`/properties/${id}`).then((response) => setProperty(response.data.data)).catch(() => setProperty(null)).finally(() => setLoading(false)); }, [id]);
  const price = useMemo(() => property ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(property.price)) : '', [property]);

  const downloadCard = async () => {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 18;
    const contentWidth = pageWidth - margin * 2;
    const pdfPrice = `Rs. ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Number(property.price))}`;
    const propertyImages = (property.media || []).filter((item) => item.type === 'image' && item.url);
    const loadedImages = (await Promise.all(propertyImages.map(async (item, index) => {
      try { return { ...(await imageToJpeg(item.url)), index }; }
      catch { return null; }
    }))).filter(Boolean);
    const coverImage = loadedImages[0] || null;

    const addPageHeader = () => {
      pdf.setFillColor(23, 63, 57);
      pdf.rect(0, 0, pageWidth, 20, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.text(pdf.splitTextToSize(property.title, contentWidth).slice(0, 1), margin, 13);
    };
    const ensureSpace = (cursor, required) => {
      if (cursor + required <= pageHeight - 22) return cursor;
      pdf.addPage();
      addPageHeader();
      return 32;
    };

    pdf.setFillColor(23, 63, 57);
    pdf.rect(0, 0, pageWidth, 55, 'F');
    pdf.setTextColor(221, 201, 141);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text('PROPERTY DETAILS', margin, 18);
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(23);
    const titleLines = pdf.splitTextToSize(property.title, contentWidth);
    pdf.text(titleLines, margin, 34);

    let cursor = Math.max(67, 34 + titleLines.length * 9 + 8);
    if (coverImage) {
      const coverHeight = 78;
      const coverData = coverImageData(coverImage, contentWidth / coverHeight);
      pdf.addImage(coverData, 'JPEG', margin, cursor, contentWidth, coverHeight, undefined, 'FAST');
      cursor += coverHeight + 10;
    }

    loadedImages.slice(1).forEach((image, index) => {
      const maxImageHeight = 94;
      let imageWidth = contentWidth;
      let imageHeight = imageWidth * image.height / image.width;
      if (imageHeight > maxImageHeight) {
        imageHeight = maxImageHeight;
        imageWidth = imageHeight * image.width / image.height;
      }
      const blockHeight = imageHeight + 13;
      if (cursor + blockHeight > pageHeight - 20) {
        pdf.addPage();
        addPageHeader();
        cursor = 31;
      }
      pdf.setTextColor(82, 100, 94);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9);
      pdf.text(`Photo ${index + 2} of ${loadedImages.length}`, margin, cursor);
      cursor += 5;
      const imageX = margin + (contentWidth - imageWidth) / 2;
      pdf.addImage(image.data, 'JPEG', imageX, cursor, imageWidth, imageHeight, undefined, 'FAST');
      cursor += imageHeight + 8;
    });

    cursor = ensureSpace(cursor, 58);

    pdf.setTextColor(138, 109, 33);
    pdf.setFontSize(11);
    pdf.text(`${property.propertyType.toUpperCase()}  |  ${property.listingType === 'SALE' ? 'FOR SALE' : 'FOR RENT'}`, margin, cursor);
    cursor += 14;
    pdf.setTextColor(23, 63, 57);
    pdf.setFontSize(25);
    pdf.text(pdfPrice, margin, cursor);
    cursor += 14;

    pdf.setTextColor(82, 100, 94);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    const locationLines = pdf.splitTextToSize(`Location: ${property.address || property.location}`, contentWidth);
    cursor = ensureSpace(cursor, locationLines.length * 5 + 17);
    pdf.text(locationLines, margin, cursor);
    cursor += locationLines.length * 5 + 5;
    pdf.text(`${property.bedrooms ?? '-'} Bedrooms    ${property.bathrooms ?? '-'} Bathrooms    ${property.area ?? '-'} ${property.areaUnit || ''}`, margin, cursor);
    cursor += 9;

    cursor = ensureSpace(cursor, 32);
    pdf.setFillColor(244, 247, 245);
    pdf.roundedRect(margin, cursor, contentWidth, 27, 3, 3, 'F');
    pdf.setTextColor(47, 118, 80);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text(`Status: ${property.status}${property.isFeatured ? '  |  Featured property' : ''}`, margin + 6, cursor + 10);
    pdf.setTextColor(82, 100, 94);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Contact: ${property.contactName || 'Property Agent'} ${property.contactPhone || ''}`, margin + 6, cursor + 20);
    cursor += 36;

    pdf.setDrawColor(220, 227, 223);
    pdf.line(margin, cursor, pageWidth - margin, cursor);
    cursor += 12;
    pdf.setTextColor(23, 63, 57);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    cursor = ensureSpace(cursor, 22);
    pdf.text('About this property', margin, cursor);
    cursor += 9;
    pdf.setTextColor(82, 100, 94);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10.5);
    const descriptionLines = pdf.splitTextToSize(property.description || 'Contact us for complete property details.', contentWidth);
    for (const line of descriptionLines) {
      cursor = ensureSpace(cursor, 7);
      pdf.text(line, margin, cursor);
      cursor += 5;
    }
    cursor += 7;

    if (property.amenities?.length) {
      cursor = ensureSpace(cursor, 22);
      pdf.setTextColor(23, 63, 57);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(14);
      pdf.text('Amenities', margin, cursor);
      cursor += 9;
      pdf.setTextColor(82, 100, 94);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10.5);
      const amenityLines = pdf.splitTextToSize(property.amenities.join(', '), contentWidth);
      for (const line of amenityLines) {
        cursor = ensureSpace(cursor, 7);
        pdf.text(line, margin, cursor);
        cursor += 5;
      }
      cursor += 8;
    }

    const totalPages = pdf.getNumberOfPages();
    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
      pdf.setPage(pageNumber);
      pdf.setDrawColor(220, 227, 223);
      pdf.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);
      pdf.setTextColor(100, 117, 111);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8.5);
      pdf.text('LIC Website Agent  |  sriponrangamins.com', margin, pageHeight - 8);
      pdf.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
    }

    const filename = property.slug || property.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    pdf.save(`${filename}-property-details.pdf`);
  };

  if (loading) return <div className="page-shell property-download-page">Loading property…</div>;
  if (!property) return <div className="page-shell property-download-page"><h1>Property not found</h1><Link to={backTo}>Go back</Link></div>;
  const cover = property.media?.find((item) => item.type === 'image' && item.url);
  return <div className="page-shell property-download-page"><Link className="admin-back-link" to={backTo}><ArrowLeft size={17}/> Back</Link><header className="download-page-header"><div><span className="eyebrow">Property card</span><h1>Review and download</h1><p>Check the property details below, then download them as a PDF.</p></div><button className="btn btn-primary" onClick={downloadCard}><Download size={18}/> Download PDF</button></header><article className="download-property-card"><div className="download-card-banner"><Building2 size={34}/><span>{property.propertyType} · {property.listingType === 'SALE' ? 'For Sale' : 'For Rent'}</span></div>{cover && <div className="download-card-cover"><img src={cover.url} alt={property.title}/></div>}<div className="download-card-body"><div className="download-card-title"><div><h2>{property.title}</h2><p><MapPin size={17}/>{property.address || property.location}</p></div><strong>{price}</strong></div><div className="download-card-facts"><span><BedDouble/> <b>{property.bedrooms ?? '—'}</b> Bedrooms</span><span><Bath/> <b>{property.bathrooms ?? '—'}</b> Bathrooms</span><span><Maximize2/> <b>{property.area ?? '—'}</b> {property.areaUnit}</span></div><h3>About this property</h3><p className="property-description">{property.description || 'Contact us for complete property details.'}</p>{property.amenities?.length > 0 && <><h3>Amenities</h3><div className="amenities-grid">{property.amenities.map((amenity) => <span key={amenity}>{amenity}</span>)}</div></>}<div className="download-card-contact"><span>Status: <b>{property.status}</b></span><span>Contact: <b>{property.contactName || 'Property Agent'} {property.contactPhone || ''}</b></span></div></div></article></div>;
}
