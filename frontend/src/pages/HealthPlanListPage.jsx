import { ArrowRight, HeartPulse } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../services/api';

export default function HealthPlanListPage() {
  const { categoryId } = useParams();
  const isAllPlans = categoryId === 'all';
  const [category, setCategory] = useState(null);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPlans([]);
    setLoading(true);
    setCategoryLoading(true);
    Promise.all([
      api.get('/star-health/products', { params: isAllPlans ? {} : { planType: categoryId } }),
      api.get('/star-health/plan-types'),
    ]).then(([productResponse, typeResponse]) => {
      setCategory(isAllPlans ? { name: 'All Health Insurance Plans' } : (typeResponse.data.data || []).find((item) => item.categorySlug === 'health-insurance' && item.slug === categoryId) || null);
      const uniquePlans = new Map((productResponse.data.data || []).map((plan) => [plan.officialUrl || plan.id, plan]));
      setPlans([...uniquePlans.values()]);
    }).catch(() => {
      setPlans([]);
      setCategory(isAllPlans ? { name: 'All Health Insurance Plans' } : defaultCategory(categoryId));
    }).finally(() => {
      setLoading(false);
      setCategoryLoading(false);
    });
  }, [categoryId, isAllPlans]);

  if (categoryLoading) return <div className="page-shell">Loading plan type...</div>;
  if (!category) return <Navigate to="/health-insurance" replace />;

  return <div className="page-shell life-catalog-page insurance-brand-page health-brand-page">
    <div className="breadcrumbs"><Link to="/">Home</Link><span>›</span><Link to="/health-insurance">Health Insurance</Link><span>›</span><strong>{category.name}</strong></div>
    <header className="catalog-heading"><h1>{category.name}</h1><p>Explore Health Insurance products available under this plan type.</p></header>
    {loading ? <div className="catalog-empty">Loading plans directly from Star Health...</div> : plans.length === 0 ? <div className="catalog-empty"><HeartPulse size={34}/><h2>Official plans are unavailable</h2><p>Please try again shortly.</p></div> : <div className="plan-list-grid">{plans.map((item) => <article className="plan-list-card" key={item.id}>
      {item.imageUrl && <img className="plan-list-image" src={item.imageUrl} alt={item.name} />}
      <div className="plan-card-top"><HeartPulse size={24}/><span>{category.name}</span></div>
      <h2>{item.name}</h2><p>{item.shortDescription || item.description}</p>
      <Link to={`/official-product/star-health?url=${encodeURIComponent(item.officialUrl)}&name=${encodeURIComponent(item.name)}&number=${encodeURIComponent(item.planNumber || '')}`} className="view-details-link">View Details <ArrowRight size={17}/></Link>
    </article>)}</div>}
  </div>;
}

function defaultCategory(slug) {
  const names = {
    'individual-family': 'Individual & Family',
    specialty: 'Specialised Health Plans',
    accident: 'Personal Accident',
    'top-up': 'Top-up & Add-on Plans',
    travel: 'Travel Insurance',
    'women-other': 'Women & Other Plans',
  };
  return names[slug] ? { name: names[slug] } : null;
}
