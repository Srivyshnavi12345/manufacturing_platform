import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { useNavigate } from "react-router-dom";
import { 
  Target, 
  Eye, 
  Award, 
  Users, 
  TrendingUp, 
  Globe,
  ArrowRight
} from "lucide-react";

const About = () => {
  const navigate = useNavigate();
  const primaryColor = "hsl(312deg, 28.04%, 41.96%)";
  const primaryLight = "hsl(312deg, 28.04%, 50%)";
  const primaryDark = "hsl(312deg, 28.04%, 35%)";

  const stats = [
    { icon: Users, label: "Team Members", value: "150+" },
    { icon: Globe, label: "Countries", value: "25+" },
    { icon: Award, label: "Awards Won", value: "12" },
    { icon: TrendingUp, label: "Years Experience", value: "8+" }
  ];

  const values = [
    {
      icon: Target,
      title: "Innovation First",
      description: "We constantly push boundaries to deliver cutting-edge solutions that transform manufacturing processes."
    },
    {
      icon: Eye,
      title: "Customer Focus",
      description: "Every decision we make is centered around delivering exceptional value and experience to our customers."
    },
    {
      icon: Award,
      title: "Excellence",
      description: "We maintain the highest standards in everything we do, from code quality to customer support."
    },
    {
      icon: Globe,
      title: "Global Impact",
      description: "Our mission is to revolutionize manufacturing worldwide and create sustainable industrial practices."
    }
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
            About ManufactureOS
          </h1>
          <p className="text-xl md:text-2xl opacity-90 max-w-3xl mx-auto">
            We're on a mission to revolutionize manufacturing through intelligent 
            automation, data-driven insights, and innovative technology solutions.
          </p>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6 text-gray-900">Our Story</h2>
              <div className="space-y-4 text-lg text-gray-600 leading-relaxed">
                <p>
                  Founded in 2016, ManufactureOS was born from a simple observation: 
                  manufacturing companies were struggling to adapt to the digital age 
                  while maintaining operational efficiency.
                </p>
                <p>
                  Our founders, experienced engineers and data scientists, recognized 
                  the gap between traditional manufacturing processes and modern 
                  technological capabilities. They envisioned a platform that could 
                  seamlessly bridge this divide.
                </p>
                <p>
                  Today, we serve over 500 manufacturing companies worldwide, 
                  helping them optimize operations, reduce costs, and scale 
                  efficiently through our comprehensive platform.
                </p>
              </div>
              <Button 
                className="mt-6 text-white"
                style={{ backgroundColor: primaryColor }}
                onClick={() => navigate("/contact")}
              >
                Join Our Journey
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              {stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <Card key={index} className="text-center p-6 bg-white border border-gray-200 shadow-sm">
                    <CardContent className="pt-6">
                      <Icon className="h-8 w-8 mx-auto mb-4" style={{ color: primaryColor }} />
                      <div 
                        className="text-3xl font-bold mb-2"
                        style={{ color: primaryColor }}
                      >
                        {stat.value}
                      </div>
                      <p className="text-gray-600 font-medium">
                        {stat.label}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="p-8 bg-white border border-gray-200 shadow-sm">
              <div className="flex items-center mb-4">
                <Target className="h-8 w-8 mr-3" style={{ color: primaryColor }} />
                <h3 className="text-2xl font-bold text-gray-900">Our Mission</h3>
              </div>
              <p className="text-lg text-gray-600 leading-relaxed">
                To empower manufacturing companies with intelligent technology solutions 
                that drive efficiency, sustainability, and growth while maintaining 
                the highest standards of quality and reliability.
              </p>
            </Card>
            
            <Card className="p-8 bg-white border border-gray-200 shadow-sm">
              <div className="flex items-center mb-4">
                <Eye className="h-8 w-8 mr-3" style={{ color: primaryColor }} />
                <h3 className="text-2xl font-bold text-gray-900">Our Vision</h3>
              </div>
              <p className="text-lg text-gray-600 leading-relaxed">
                To become the global leader in manufacturing technology, creating 
                a world where every factory operates at peak efficiency while 
                minimizing environmental impact and maximizing human potential.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900">Our Values</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              The principles that guide everything we do
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => {
              const Icon = value.icon;
              return (
                <Card key={index} className="text-center p-6 group hover:shadow-lg transition-all duration-300 bg-white border border-gray-200">
                  <CardContent className="pt-6">
                    <div 
                      className="h-16 w-16 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors duration-300"
                      style={{ backgroundColor: `${primaryColor}15` }}
                    >
                      <Icon 
                        className="h-8 w-8 transition-colors duration-300" 
                        style={{ color: primaryColor }} 
                      />
                    </div>
                    <h3 className="text-xl font-bold mb-3 text-gray-900">{value.title}</h3>
                    <p className="text-gray-600">{value.description}</p>
                  </CardContent>
                </Card>
              );
            })}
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
            Want to Learn More?
          </h2>
          <p className="text-xl mb-8 opacity-90 max-w-2xl mx-auto">
            Get in touch with our team to discover how ManufactureOS can 
            transform your manufacturing operations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg"
              onClick={() => navigate("/contact")}
              className="px-8 py-4 text-lg font-semibold bg-white text-gray-900 hover:bg-gray-100"
            >
              Contact Us
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => navigate("/features")}
              className="px-8 py-4 text-lg font-semibold border-white text-white hover:bg-white hover:text-gray-900"
            >
              Explore Features
            </Button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default About;