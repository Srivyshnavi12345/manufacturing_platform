import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  CheckCircle,
  ArrowRight,
  Play
} from "lucide-react";

const LandingPage = () => {
  const navigate = useNavigate();
  const primaryColor = "hsl(312deg, 28.04%, 41.96%)";
  const primaryLight = "hsl(312deg, 28.04%, 50%)";
  const primaryDark = "hsl(312deg, 28.04%, 35%)";

  const features = [
    {
      icon: BarChart3,
      title: "Real-time Analytics",
      description: "Monitor production metrics, efficiency rates, and performance indicators in real-time with advanced dashboards."
    },
    {
      icon: Cog,
      title: "Smart Automation",
      description: "Automate workflows, reduce manual tasks, and optimize manufacturing processes with AI-driven insights."
    },
    {
      icon: Shield,
      title: "Enterprise Security",
      description: "Bank-level security with end-to-end encryption, role-based access control, and compliance standards."
    },
    {
      icon: Zap,
      title: "Lightning Fast",
      description: "Process millions of data points instantly with our high-performance cloud infrastructure."
    },
    {
      icon: Users,
      title: "Team Collaboration",
      description: "Connect teams across departments with real-time communication and shared project management tools."
    },
    {
      icon: TrendingUp,
      title: "Growth Insights",
      description: "Identify bottlenecks, predict maintenance needs, and optimize resource allocation for maximum ROI."
    }
  ];

  const benefits = [
    "Reduce operational costs by up to 30%",
    "Increase production efficiency by 25%",
    "Minimize equipment downtime",
    "Improve quality control processes",
    "Scale operations seamlessly",
    "24/7 expert support included"
  ];

  return (
    <div className="min-h-screen bg-white">
      <Navigation />
      
      {/* Hero Section */}
      <section 
        className="relative overflow-hidden py-24 lg:py-32"
        style={{ 
          background: `linear-gradient(135deg, ${primaryColor}15 0%, ${primaryColor}05 50%, white 100%)`
        }}
      >
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight text-gray-900">
              Transform Your
              <span 
                className="block"
                style={{ color: primaryColor }}
              >
                Manufacturing
              </span>
              Operations
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-gray-700 leading-relaxed max-w-3xl mx-auto">
              Revolutionary platform that combines IoT, AI, and analytics to optimize 
              production, reduce costs, and drive unprecedented efficiency in manufacturing.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                size="lg"
                onClick={() => navigate("/login")}
                className="px-8 py-4 text-lg font-semibold text-white"
                style={{ backgroundColor: primaryColor }}
              >
                Start Free Trial
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                className="px-8 py-4 text-lg font-semibold border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                <Play className="mr-2 h-5 w-5" />
                Watch Demo
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">
              Powerful Features for Modern Manufacturing
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Everything you need to digitize, optimize, and scale your manufacturing operations
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card 
                  key={index} 
                  className="group hover:shadow-lg transition-all duration-300 border-0 bg-white"
                >
                  <CardHeader>
                    <div 
                      className="h-12 w-12 rounded-lg flex items-center justify-center mb-4 group-hover:text-white transition-all duration-300"
                      style={{ 
                        backgroundColor: `${primaryColor}15`,
                        color: primaryColor
                      }}
                    >
                      <Icon className="h-6 w-6" />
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
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6 text-gray-900">
                Why Leading Manufacturers Choose ManufactureOS
              </h2>
              <p className="text-xl text-gray-600 mb-8">
                Join thousands of companies that have transformed their operations 
                with our comprehensive manufacturing platform.
              </p>
              <div className="space-y-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle 
                      className="h-5 w-5 flex-shrink-0" 
                      style={{ color: primaryColor }} 
                    />
                    <span className="text-lg text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
              <div className="mt-8">
                <Button 
                  size="lg"
                  onClick={() => navigate("/contact")}
                  className="text-white px-6 py-3"
                  style={{ backgroundColor: primaryColor }}
                >
                  Schedule a Demo
                </Button>
              </div>
            </div>
            
            <div className="relative">
              <Card className="p-8 bg-white border-0 shadow-xl">
                <div className="text-center">
                  <div 
                    className="text-4xl font-bold mb-2"
                    style={{ color: primaryColor }}
                  >
                    500+
                  </div>
                  <p className="text-gray-600 mb-6">Manufacturing Companies Trust Us</p>
                  
                  <div className="grid grid-cols-2 gap-6 text-center">
                    <div>
                      <div 
                        className="text-2xl font-bold mb-1"
                        style={{ color: primaryColor }}
                      >
                        99.9%
                      </div>
                      <p className="text-sm text-gray-600">Uptime SLA</p>
                    </div>
                    <div>
                      <div 
                        className="text-2xl font-bold mb-1"
                        style={{ color: primaryColor }}
                      >
                        30%
                      </div>
                      <p className="text-sm text-gray-600">Cost Reduction</p>
                    </div>
                    <div>
                      <div 
                        className="text-2xl font-bold mb-1"
                        style={{ color: primaryColor }}
                      >
                        25%
                      </div>
                      <p className="text-sm text-gray-600">Efficiency Gain</p>
                    </div>
                    <div>
                      <div 
                        className="text-2xl font-bold mb-1"
                        style={{ color: primaryColor }}
                      >
                        24/7
                      </div>
                      <p className="text-sm text-gray-600">Support</p>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section 
        className="py-20 text-white"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">
            Ready to Transform Your Manufacturing?
          </h2>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            Start your free trial today and see how ManufactureOS can revolutionize 
            your operations in just 30 days.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg"
              onClick={() => navigate("/login")}
              className="px-8 py-4 text-lg font-semibold bg-white text-gray-900 hover:bg-gray-100"
            >
              Start Free Trial
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => navigate("/contact")}
              className="px-8 py-4 text-lg font-semibold border-white text-white hover:bg-white hover:text-gray-900"
            >
              Contact Sales
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;