import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../services/api';
import { getLifeCategory, lifeCategories } from '../data/lifeProducts';

export default function LifePlanListPage() {
  const { categoryId } = useParams();
  const isAllPlans = categoryId === 'all';
  const category = isAllPlans ? { name: 'All Life Insurance Plans' } : getLifeCategory(categoryId);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setPlans([]); setLoading(true);
    const requests = isAllPlans
      ? lifeCategories.map((item) => api.get('/lic-products', { params: { planType: item.id } }))
      : [api.get('/lic-products', { params: { planType: categoryId } })];
    Promise.allSettled(requests).then((results) => {
      const responses = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
      const uniquePlans = new Map(responses.flatMap(({ data }) => data.data || []).map((plan) => [plan.officialUrl || plan.id, plan]));
      setPlans([...uniquePlans.values()]);
    }).finally(() => setLoading(false));
  }, [categoryId, isAllPlans]);
  if (!category) return <Navigate to="/life-insurance" replace />;
  return <div className="page-shell life-catalog-page insurance-brand-page life-brand-page">
    <div className="breadcrumbs"><Link to="/">Home</Link><span>›</span><Link to="/life-insurance">Life Insurance</Link><span>›</span><strong>{category.name}</strong></div>
    <header className="catalog-heading"><h1>{category.name}</h1><p>Secure your future with plans that offer both protection and savings.</p></header>
    {loading ? <div className="catalog-empty">Loading plans directly from LIC India...</div> : plans.length === 0 ? <div className="catalog-empty"><ShieldCheck size={34}/><h2>Official plans are unavailable</h2><p>Please try again shortly.</p></div> : <div className="plan-list-grid">{plans.map((item) => <article className="plan-list-card" key={item.id}>
      {item.imageUrl && <img className="plan-list-image" src={item.imageUrl} alt={item.name} />}
      <div className="plan-card-top"><ShieldCheck size={24}/><span>{isAllPlans ? 'LIC' : category.name.replace(' Plans','')}</span></div>
      <h2>{item.name}</h2><p>{isAllPlans ? 'Life Insurance' : category.name.replace(' Plans','')} {item.ageRange ? `• ${item.ageRange}` : ''}</p>
      <Link to={`/official-product/lic?url=${encodeURIComponent(item.officialUrl)}&name=${encodeURIComponent(item.name)}&number=${encodeURIComponent(item.planNumber || '')}`} className="view-details-link">View Details <ArrowRight size={17}/></Link>
    </article>)}</div>}
  </div>;
}
