import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";
import { 
  BarChart3, 
  Cog, 
  Shield, 
  Zap, 
  Users, 
  TrendingUp,
  Database,
  Cloud,
  Smartphone,
  Bell,
  Lock,
  Settings,
  CheckCircle,
  ArrowRight
} from "lucide-react";

const Features = () => {
  const navigate = useNavigate();
  const primaryColor = "hsl(312deg, 28.04%, 41.96%)";
  const primaryLight = "hsl(312deg, 28.04%, 50%)";
  const primaryDark = "hsl(312deg, 28.04%, 35%)";

  const featuresData = [
    {
      category: "Analytics & Reporting",
      icon: BarChart3,
      features: [
        {
          icon: TrendingUp,
          title: "Real-time Dashboard",
          description: "Monitor KPIs, production metrics, and equipment status in real-time with customizable dashboards.",
          badge: "Popular"
        },
        {
          icon: BarChart3,
          title: "Advanced Analytics",
          description: "Deep insights with predictive analytics, trend analysis, and machine learning algorithms.",
          badge: "AI-Powered"
        },
        {
          icon: Database,
          title: "Data Integration",
          description: "Connect multiple data sources and create unified views across your entire operation.",
          badge: null
        }
      ]
    },
    {
      category: "Automation & Control",
      icon: Cog,
      features: [
        {
          icon: Cog,
          title: "Smart Automation",
          description: "Automate repetitive tasks, workflows, and decision-making processes with AI assistance.",
          badge: "New"
        },
        {
          icon: Settings,
          title: "Process Optimization",
          description: "Optimize manufacturing processes automatically based on performance data and constraints.",
          badge: null
        },
        {
          icon: Bell,
          title: "Intelligent Alerts",
          description: "Receive smart notifications about anomalies, maintenance needs, and performance issues.",
          badge: null
        }
      ]
    },
    {
      category: "Security & Compliance",
      icon: Shield,
      features: [
        {
          icon: Lock,
          title: "Enterprise Security",
          description: "Bank-level encryption, multi-factor authentication, and role-based access control.",
          badge: "Enterprise"
        },
        {
          icon: Shield,
          title: "Compliance Management",
          description: "Built-in compliance tools for ISO, FDA, and other industry standards and regulations.",
          badge: null
        },
        {
          icon: Database,
          title: "Audit Trails",
          description: "Complete audit trails and data lineage tracking for regulatory compliance and quality control.",
          badge: null
        }
      ]
    },
    {
      category: "Collaboration & Mobility",
      icon: Users,
      features: [
        {
          icon: Users,
          title: "Team Collaboration",
          description: "Real-time collaboration tools, shared workspaces, and cross-department communication.",
          badge: null
        },
        {
          icon: Smartphone,
          title: "Mobile Access",
          description: "Full platform access on mobile devices with offline capabilities and push notifications.",
          badge: "Mobile"
        },
        {
          icon: Cloud,
          title: "Cloud Infrastructure",
          description: "Scalable cloud architecture with 99.9% uptime SLA and global data centers.",
          badge: "Reliable"
        }
      ]
    }
  ];

  const integrations = [
    "SAP", "Oracle", "Microsoft Dynamics", "Salesforce", "QuickBooks",
    "Slack", "Teams", "Jira", "AWS", "Azure", "Google Cloud"
  ];

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      
      {/* Hero Section */}
      <section 
        className="py-20 text-white"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Powerful Features
          </h1>
          <p className="text-xl md:text-2xl opacity-90 max-w-3xl mx-auto mb-8">
            Comprehensive tools and capabilities designed to transform 
            your manufacturing operations from the ground up.
          </p>
          <Button 
            size="lg"
            onClick={() => navigate("/login")}
            className="px-8 py-4 text-lg font-semibold bg-white text-gray-900 hover:bg-gray-100"
          >
            Start Free Trial
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>

      {/* Features Categories */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          {featuresData.map((category, categoryIndex) => {
            const CategoryIcon = category.icon;
            return (
              <div key={categoryIndex} className="mb-20 last:mb-0">
                <div className="text-center mb-12">
                  <div className="flex items-center justify-center mb-4">
                    <CategoryIcon className="h-10 w-10 mr-3" style={{ color: primaryColor }} />
                    <h2 className="text-3xl md:text-4xl font-bold text-gray-900">{category.category}</h2>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {category.features.map((feature, featureIndex) => {
                    const FeatureIcon = feature.icon;
                    return (
                      <Card 
                        key={featureIndex} 
                        className="group hover:shadow-lg transition-all duration-300 bg-white border border-gray-200"
                      >
                        <CardHeader>
                          <div className="flex items-center justify-between mb-4">
                            <div 
                              className="h-12 w-12 rounded-lg flex items-center justify-center transition-all duration-300"
                              style={{ backgroundColor: `${primaryColor}15` }}
                            >
                              <FeatureIcon className="h-6 w-6" style={{ color: primaryColor }} />
                            </div>
                            {feature.badge && (
                              <Badge 
                                variant="secondary" 
                                className="text-xs"
                                style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                              >
                                {feature.badge}
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-xl text-gray-900">{feature.title}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-gray-600">{feature.description}</p>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Integrations Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
              Seamless Integrations
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Connect with your existing tools and systems for a unified workflow
            </p>
          </div>
          
          <div className="flex flex-wrap justify-center gap-4 mb-12">
            {integrations.map((integration, index) => (
              <Badge 
                key={index} 
                variant="outline" 
                className="px-4 py-2 text-sm font-medium transition-colors cursor-default hover:bg-gray-200"
                style={{ color: primaryColor, borderColor: primaryColor }}
              >
                {integration}
              </Badge>
            ))}
          </div>
          
          <div className="text-center">
            <p className="text-gray-600 mb-4">
              And 200+ more integrations available through our API platform
            </p>
            <Button 
              variant="outline"
              onClick={() => navigate("/contact")}
              style={{ color: primaryColor, borderColor: primaryColor }}
            >
              Request Custom Integration
            </Button>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6 text-gray-900">
                Why Choose Our Platform?
              </h2>
              <div className="space-y-4">
                {[
                  "Reduce implementation time by 60%",
                  "Increase operational efficiency by 25%",
                  "Lower maintenance costs by 40%",
                  "Improve quality control by 35%",
                  "Enhance worker safety protocols",
                  "Scale operations without limits"
                ].map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="h-5 w-5 flex-shrink-0" style={{ color: primaryColor }} />
                    <span className="text-lg text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
              <div className="mt-8 space-y-4">
                <Button 
                  size="lg"
                  onClick={() => navigate("/login")}
                  className="mr-4 text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  Start Free Trial
                </Button>
                <Button 
                  variant="outline" 
                  size="lg"
                  onClick={() => navigate("/contact")}
                  style={{ color: primaryColor, borderColor: primaryColor }}
                >
                  Schedule Demo
                </Button>
              </div>
            </div>
            
            <Card className="p-8 bg-white border border-gray-200 shadow-lg">
              <div className="text-center space-y-6">
                <h3 className="text-2xl font-bold text-gray-900">Ready to Get Started?</h3>
                <div className="grid grid-cols-1 gap-4 text-left">
                  <div className="flex items-center space-x-3 text-gray-700">
                    <CheckCircle className="h-5 w-5" style={{ color: primaryColor }} />
                    <span>30-day free trial</span>
                  </div>
                  <div className="flex items-center space-x-3 text-gray-700">
                    <CheckCircle className="h-5 w-5" style={{ color: primaryColor }} />
                    <span>No credit card required</span>
                  </div>
                  <div className="flex items-center space-x-3 text-gray-700">
                    <CheckCircle className="h-5 w-5" style={{ color: primaryColor }} />
                    <span>Full feature access</span>
                  </div>
                  <div className="flex items-center space-x-3 text-gray-700">
                    <CheckCircle className="h-5 w-5" style={{ color: primaryColor }} />
                    <span>24/7 support included</span>
                  </div>
                </div>
                <Button 
                  className="w-full text-white"
                  style={{ backgroundColor: primaryColor }}
                  onClick={() => navigate("/login")}
                >
                  Get Started Now
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Features;